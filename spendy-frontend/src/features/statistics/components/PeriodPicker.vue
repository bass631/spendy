<script setup lang="ts">
import { computed } from 'vue'
import DateRangePicker from './DateRangePicker.vue'
import { formatPresetPeriod, movePresetPeriod, todayInMoscow } from '@/features/statistics/statisticsPeriod'
import type { DateRange, PeriodMode, PeriodSelection, PresetPeriod } from '@/features/statistics/statisticsPeriod'

const selection = defineModel<PeriodSelection>({ required: true })

const periods: { value: PeriodMode, label: string }[] = [
  { value: 'day', label: 'День' },
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
  { value: 'year', label: 'Год' },
  { value: 'custom', label: 'Период' },
]

const arrowLabels: Record<PresetPeriod, [string, string]> = {
  day: ['Предыдущий день', 'Следующий день'],
  week: ['Предыдущая неделя', 'Следующая неделя'],
  month: ['Предыдущий месяц', 'Следующий месяц'],
  year: ['Предыдущий год', 'Следующий год'],
}

const navigation = computed(() => {
  const { mode, anchor } = selection.value
  if (mode === 'custom') return null
  const [previous, next] = arrowLabels[mode]
  return { label: formatPresetPeriod(mode, anchor), previous, next }
})

function selectMode(mode: PeriodMode) {
  if (mode === selection.value.mode) return
  const anchor = mode === 'custom' ? selection.value.anchor : todayInMoscow()
  selection.value = { ...selection.value, mode, anchor }
}

function stepPeriod(step: number) {
  const { mode, anchor } = selection.value
  if (mode === 'custom') return
  selection.value = { ...selection.value, anchor: movePresetPeriod(mode, anchor, step) }
}

function selectRange(custom: DateRange) {
  selection.value = { ...selection.value, custom }
}
</script>

<template>
  <div class="period-picker">
    <div class="period-tabs" role="group" aria-label="Период статистики">
      <button
        v-for="period in periods"
        :key="period.value"
        type="button"
        class="period-tab"
        :aria-pressed="selection.mode === period.value"
        @click="selectMode(period.value)"
      >
        {{ period.label }}
      </button>
    </div>
    <div v-if="navigation" class="period-navigation">
      <button type="button" class="period-arrow" :aria-label="navigation.previous" @click="stepPeriod(-1)">
        <span aria-hidden="true">‹</span>
      </button>
      <output class="period-label" aria-live="polite">{{ navigation.label }}</output>
      <button type="button" class="period-arrow" :aria-label="navigation.next" @click="stepPeriod(1)">
        <span aria-hidden="true">›</span>
      </button>
    </div>
    <DateRangePicker v-else :model-value="selection.custom" @update:model-value="selectRange" />
  </div>
</template>

<style scoped>
.period-picker {
  display: grid;
  gap: 8px;
}

.period-tabs {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 5px;
}

.period-navigation {
  display: grid;
  grid-template-columns: var(--touch-target-min) minmax(0, 1fr) var(--touch-target-min);
  gap: 6px;
}

.period-tab,
.period-arrow,
.period-label {
  min-height: var(--touch-target-min);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text-secondary);
}

.period-tab,
.period-arrow {
  cursor: pointer;
  touch-action: manipulation;
}

.period-tab {
  padding: 4px 1px;
  font-size: 13px;
}

.period-tab[aria-pressed="true"] {
  border-color: var(--color-primary-dark);
  background: var(--color-primary-dark);
  color: #fff;
}

.period-arrow {
  color: var(--color-primary-dark);
  font-size: 26px;
  line-height: 1;
}

.period-label {
  display: grid;
  place-items: center;
  padding: 4px 6px;
  color: var(--color-text);
  font-size: 14px;
  font-weight: 600;
  text-align: center;
}
</style>
