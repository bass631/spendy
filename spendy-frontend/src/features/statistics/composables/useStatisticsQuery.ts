import { useStatisticsStore } from '@/features/statistics/store/statisticsStore'
import { storeToRefs } from 'pinia'
import { watch } from 'vue'

export function useStatisticsQuery() {
  const store = useStatisticsStore()
  const refs = storeToRefs(store)

  watch(refs.query, (query, _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    void store.loadStatistics(query, controller.signal)
  }, { immediate: true })

  return refs
}
