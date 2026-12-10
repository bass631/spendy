import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore, isTokenExpired } from '@/features/auth/store/authStore'

// setTimeout переполняется на задержках больше ~24.8 дня
const MAX_TIMEOUT_MS = 2 ** 31 - 1

/**
 * Автоматический выход при окончании жизни JWT.
 * Таймер ставится на момент `exp` токена; дополнительно срок проверяется при возврате
 * во вкладку/приложение, т.к. мобильные браузеры замораживают таймеры в фоне.
 */
export function useSessionExpiry() {
  const authStore = useAuthStore()
  const router = useRouter()
  let timer: ReturnType<typeof setTimeout> | null = null

  function clearTimer() {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  function checkExpiry() {
    if (isTokenExpired(authStore.accessToken)) {
      authStore.expireSession()
    }
  }

  function schedule(expiresAt: number | null) {
    clearTimer()
    if (expiresAt === null) return
    const delay = expiresAt - Date.now()
    if (delay <= 0) {
      authStore.expireSession()
      return
    }
    timer = setTimeout(() => {
      timer = null
      checkExpiry()
      if (authStore.isAuthenticated) schedule(authStore.tokenExpiresAt)
    }, Math.min(delay, MAX_TIMEOUT_MS))
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') checkExpiry()
  }

  watch(() => authStore.tokenExpiresAt, schedule, { immediate: true })

  watch(
    () => authStore.sessionExpired,
    (expired) => {
      if (expired && router.currentRoute.value.name !== 'login') {
        router.replace('/login')
      }
    },
  )

  onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange)
    clearTimer()
  })
}
