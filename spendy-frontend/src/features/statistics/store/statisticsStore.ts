import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as statisticsApi from '@/shared/api/statistics'
import type { StatisticsResponse, StatisticsQuery } from '@/shared/api/statistics'
import { getPeriodRange, todayInMoscow } from '@/features/statistics/statisticsPeriod'
import type { PeriodSelection } from '@/features/statistics/statisticsPeriod'

export const useStatisticsStore = defineStore('statistics', () => {
  const data = ref<StatisticsResponse | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const selection = ref<PeriodSelection>({
    mode: 'month',
    anchor: todayInMoscow(),
    custom: { from: '', to: '' },
  })
  const query = computed<StatisticsQuery | null>(() => {
    const range = getPeriodRange(selection.value)
    return range ? { period: 'custom', ...range } : null
  })

  async function loadStatistics(query: StatisticsQuery | null, signal: AbortSignal) {
    loading.value = !!query
    data.value = null
    error.value = null
    if (!query) return
    try {
      const res = await statisticsApi.fetchStatistics(query, signal)
      if (!signal.aborted) data.value = res.data
    } catch {
      if (!signal.aborted) error.value = 'Не удалось загрузить статистику'
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  return { data, loading, error, selection, query, loadStatistics }
})
