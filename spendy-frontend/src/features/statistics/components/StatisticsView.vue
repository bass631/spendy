<script setup lang="ts">
import { ref, inject, watch } from 'vue'
import PeriodPicker from './PeriodPicker.vue'
import StatisticsChart from './StatisticsChart.vue'
import StatisticsTable from './StatisticsTable.vue'
import { exportStatistics } from '@/shared/api/statistics'
import type { StatisticsReport } from '@/shared/api/statistics'
import { useStatisticsQuery } from '@/features/statistics/composables/useStatisticsQuery'

const { data, loading, error, selection, query } = useStatisticsQuery()
const showChart = ref(true)

const exportLoading = ref(false)
const exportRequest = inject('exportRequest', ref<{ report: StatisticsReport } | null>(null))
watch(exportRequest, async (request) => {
  const selectedQuery = query.value
  if (!request || exportLoading.value || loading.value || !data.value || !selectedQuery) return
  exportLoading.value = true
  try {
    const res = await exportStatistics(selectedQuery, request.report)
    const url = URL.createObjectURL(new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
    const a = document.createElement('a')
    a.href = url
    const disposition = res.headers['content-disposition']
    const filename = typeof disposition === 'string' ? disposition.match(/\bfilename="?([^";]+)"?/i)?.[1] : undefined
    a.download = filename ?? (request.report === 'detailed' ? 'statistics-detailed.xlsx' : 'statistics.xlsx')
    a.click()
    URL.revokeObjectURL(url)
  } finally {
    exportLoading.value = false
  }
})
</script>

<template>
  <div class="statistics-view">
    <div class="statistics-sticky">
      <PeriodPicker v-model="selection" />

      <div class="statistics-mode-toggle">
        <button
          class="mode-btn"
          :class="{ 'mode-btn--active': showChart }"
          @click="showChart = true"
        >
          График
        </button>
        <button
          class="mode-btn"
          :class="{ 'mode-btn--active': !showChart }"
          @click="showChart = false"
        >
          Таблица
        </button>
      </div>
    </div>

    <div v-if="loading" class="statistics-loading">Загрузка...</div>
    <p v-else-if="error" class="statistics-loading" role="alert">{{ error }}</p>
    <template v-else-if="data && query">
      <p class="statistics-total">Общая сумма: {{ data.totalAmount.toFixed(2) }}</p>
      <StatisticsChart v-if="showChart" :category-stats="data.categoryStats" />
      <StatisticsTable v-else :category-stats="data.categoryStats" :total-amount="data.totalAmount" :query="query" />
    </template>
  </div>
</template>

<style scoped>
.statistics-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  -webkit-overflow-scrolling: touch;
}

.statistics-sticky {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--color-bg);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.statistics-mode-toggle {
  display: flex;
  gap: 6px;
  margin-bottom: 16px;
}

.mode-btn {
  flex: 1;
  padding: 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.mode-btn--active {
  background: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.statistics-loading {
  text-align: center;
  padding: 32px;
  color: var(--color-text-secondary);
}

.statistics-total {
  font-size: 18px;
  font-weight: 600;
  text-align: center;
  margin-bottom: 16px;
  color: var(--color-text);
}
</style>
