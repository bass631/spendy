import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '@/shared/api/auth'

/** Момент истечения JWT (мс, из claim `exp`) или null, если токен не читается. */
export function getTokenExpiresAt(token: string | null): number | null {
  if (!token) return null
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload))
    return typeof exp === 'number' ? exp * 1000 : null
  } catch {
    return null
  }
}

export function isTokenExpired(token: string | null, now = Date.now()): boolean {
  const expiresAt = getTokenExpiresAt(token)
  return expiresAt !== null && expiresAt <= now
}

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref(localStorage.getItem('accessToken'))
  const refreshToken = ref(localStorage.getItem('refreshToken'))
  const sessionExpired = ref(false)

  const isAuthenticated = computed(() => !!accessToken.value)
  const tokenExpiresAt = computed(() => getTokenExpiresAt(accessToken.value))

  async function login(username: string, password: string) {
    const res = await authApi.login({ username, password })
    setTokens(res.data.token, '')
    sessionExpired.value = false
  }

  function setTokens(access: string, refresh: string) {
    accessToken.value = access
    refreshToken.value = refresh
    localStorage.setItem('accessToken', access)
    localStorage.setItem('refreshToken', refresh)
  }

  function logout() {
    const rt = refreshToken.value
    accessToken.value = null
    refreshToken.value = null
    sessionExpired.value = false
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    if (rt) {
      authApi.logout(rt).catch(() => {})
    }
  }

  /** Выход по окончании жизни токена: сессия сбрасывается, на экране входа показывается баннер. */
  function expireSession() {
    if (!accessToken.value) return
    logout()
    sessionExpired.value = true
  }

  return {
    accessToken,
    refreshToken,
    sessionExpired,
    isAuthenticated,
    tokenExpiresAt,
    login,
    logout,
    expireSession,
    setTokens,
  }
})
