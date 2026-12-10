import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { useAuthStore, getTokenExpiresAt, isTokenExpired } from '@/features/auth/store/authStore'
import { useSessionExpiry } from '@/features/auth/composables/useSessionExpiry'

// Node 22+ подменяет jsdom-овский localStorage собственным (без --localstorage-file он undefined)
const memoryStorage = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memoryStorage.get(k) ?? null,
  setItem: (k: string, v: string) => memoryStorage.set(k, String(v)),
  removeItem: (k: string) => memoryStorage.delete(k),
  clear: () => memoryStorage.clear(),
})

function makeToken(expSeconds: number): string {
  const encode = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '')
  return `${encode({ alg: 'HS256' })}.${encode({ sub: 'user1', exp: expSeconds })}.signature`
}

describe('JWT expiration helpers', () => {
  it('reads exp claim in milliseconds', () => {
    expect(getTokenExpiresAt(makeToken(1_700_000_000))).toBe(1_700_000_000_000)
  })

  it('returns null for missing or malformed token', () => {
    expect(getTokenExpiresAt(null)).toBeNull()
    expect(getTokenExpiresAt('not-a-jwt')).toBeNull()
  })

  it('detects expired token', () => {
    const exp = 1_700_000_000
    expect(isTokenExpired(makeToken(exp), exp * 1000)).toBe(true)
    expect(isTokenExpired(makeToken(exp), exp * 1000 - 1)).toBe(false)
  })
})

describe('authStore.expireSession', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('clears tokens and raises sessionExpired flag', () => {
    const store = useAuthStore()
    store.setTokens(makeToken(Date.now() / 1000 + 60), '')
    store.expireSession()
    expect(store.isAuthenticated).toBe(false)
    expect(store.sessionExpired).toBe(true)
    expect(localStorage.getItem('accessToken')).toBeNull()
  })

  it('does nothing when already logged out', () => {
    const store = useAuthStore()
    store.expireSession()
    expect(store.sessionExpired).toBe(false)
  })

  it('manual logout does not show expired banner', () => {
    const store = useAuthStore()
    store.setTokens(makeToken(Date.now() / 1000 + 60), '')
    store.logout()
    expect(store.sessionExpired).toBe(false)
  })
})

describe('useSessionExpiry', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function setup() {
    const pinia = createPinia()
    setActivePinia(pinia)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/login', name: 'login', component: { render: () => null } },
        { path: '/tracking', name: 'tracking', component: { render: () => null } },
      ],
    })
    router.push('/tracking')
    await router.isReady()
    const Host = defineComponent({
      setup() {
        useSessionExpiry()
        return () => h('div')
      },
    })
    const wrapper = mount(Host, { global: { plugins: [pinia, router] } })
    return { store: useAuthStore(), router, wrapper }
  }

  it('logs out and redirects to login when token lifetime ends', async () => {
    localStorage.setItem('accessToken', makeToken(Math.floor(Date.now() / 1000) + 5))
    const { store, router } = await setup()
    expect(store.isAuthenticated).toBe(true)

    vi.advanceTimersByTime(5_000)
    await nextTick()
    await vi.runAllTimersAsync()

    expect(store.isAuthenticated).toBe(false)
    expect(store.sessionExpired).toBe(true)
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('logs out immediately when stored token is already expired', async () => {
    localStorage.setItem('accessToken', makeToken(Math.floor(Date.now() / 1000) - 1))
    const { store } = await setup()
    expect(store.sessionExpired).toBe(true)
  })
})
