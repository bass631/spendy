<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useId } from 'vue'
import {
  formatDate, formatMonth, mondayOf, shiftDays, shiftMonths, todayInMoscow,
} from '@/features/statistics/statisticsPeriod'
import type { DateRange } from '@/features/statistics/statisticsPeriod'

const range = defineModel<DateRange>({ required: true })
type Field = keyof DateRange

const fields: { key: Field, short: string, label: string }[] = [
  { key: 'from', short: 'С', label: 'Начало периода' },
  { key: 'to', short: 'По', label: 'Конец периода' },
]
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const dialogId = useId()
const picker = ref<HTMLDivElement | null>(null)
const activeField = ref<Field | null>(null)
const today = ref(todayInMoscow())
const activeDay = ref(today.value)
const month = computed(() => shiftMonths(activeDay.value, 0))
const reversed = computed(() => !!range.value.from && !!range.value.to && range.value.from > range.value.to)
const days = computed(() => {
  const first = mondayOf(month.value)
  const next = shiftMonths(month.value, 1)
  const end = shiftDays(mondayOf(shiftDays(next, -1)), 6)
  const dates: string[] = []
  for (let date = first; date <= end; date = shiftDays(date, 1)) dates.push(date)
  return dates
})

function focusActiveDay() {
  nextTick(() => picker.value?.querySelector<HTMLButtonElement>(`[data-date="${activeDay.value}"]`)?.focus())
}

function toggleCalendar(field: Field) {
  if (activeField.value === field) {
    closeCalendar(true)
    return
  }
  today.value = todayInMoscow()
  activeDay.value = range.value[field] || range.value[field === 'from' ? 'to' : 'from'] || today.value
  activeField.value = field
  focusActiveDay()
}

function closeCalendar(focusTrigger = false) {
  const field = activeField.value
  activeField.value = null
  if (focusTrigger && field) picker.value?.querySelector<HTMLButtonElement>(`[data-field="${field}"]`)?.focus()
}

function selectDate(date: string) {
  if (!activeField.value) return
  range.value = { ...range.value, [activeField.value]: date }
  closeCalendar(true)
}

function onDayKey(event: KeyboardEvent, day: string) {
  switch (event.key) {
    case 'ArrowLeft':
      activeDay.value = shiftDays(day, -1)
      break
    case 'ArrowRight':
      activeDay.value = shiftDays(day, 1)
      break
    case 'ArrowUp':
      activeDay.value = shiftDays(day, -7)
      break
    case 'ArrowDown':
      activeDay.value = shiftDays(day, 7)
      break
    case 'Home':
      activeDay.value = mondayOf(day)
      break
    case 'End':
      activeDay.value = shiftDays(mondayOf(day), 6)
      break
    case 'PageUp':
      activeDay.value = shiftMonths(day, event.shiftKey ? -12 : -1)
      break
    case 'PageDown':
      activeDay.value = shiftMonths(day, event.shiftKey ? 12 : 1)
      break
    default:
      return
  }
  event.preventDefault()
  focusActiveDay()
}

function closeOnOutsideClick(event: PointerEvent) {
  if (event.target instanceof Node && !picker.value?.contains(event.target)) closeCalendar()
}

function closeOnFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !picker.value?.contains(event.relatedTarget)) closeCalendar()
}

onMounted(() => document.addEventListener('pointerdown', closeOnOutsideClick))
onUnmounted(() => document.removeEventListener('pointerdown', closeOnOutsideClick))
</script>

<template>
  <div ref="picker" class="date-range" @focusout="closeOnFocusOut" @keydown.esc="closeCalendar(true)">
    <div class="date-range-fields">
      <div v-for="field in fields" :key="field.key" class="date-range-field">
        <span aria-hidden="true">{{ field.short }}</span>
        <button
          type="button"
          class="date-range-trigger"
          :data-field="field.key"
          :aria-label="field.label + (range[field.key] ? ', ' + formatDate(range[field.key]) : ', выбрать дату')"
          aria-haspopup="dialog"
          :aria-controls="activeField === field.key ? dialogId : undefined"
          :aria-expanded="activeField === field.key"
          :aria-invalid="field.key === 'to' && reversed"
          @click="toggleCalendar(field.key)"
        >
          {{ range[field.key] ? range[field.key].split('-').reverse().join('.') : 'Выбрать дату' }}
        </button>
      </div>
    </div>
    <p v-if="reversed" class="date-range-error" role="alert">Дата окончания должна быть не раньше даты начала.</p>

    <div
      v-if="activeField"
      :id="dialogId"
      class="date-calendar"
      role="dialog"
      :aria-label="activeField === 'from' ? 'Выбор начала периода' : 'Выбор конца периода'"
    >
      <div class="date-calendar-header">
        <button type="button" aria-label="Предыдущий месяц" @click="activeDay = shiftMonths(activeDay, -1)">
          <span aria-hidden="true">‹</span>
        </button>
        <span aria-live="polite">{{ formatMonth(month) }}</span>
        <button type="button" aria-label="Следующий месяц" @click="activeDay = shiftMonths(activeDay, 1)">
          <span aria-hidden="true">›</span>
        </button>
      </div>
      <div class="date-calendar-days">
        <span v-for="weekday in weekdays" :key="weekday" class="date-calendar-weekday" aria-hidden="true">
          {{ weekday }}
        </span>
        <button
          v-for="day in days"
          :key="day"
          type="button"
          :data-date="day"
          :class="{ 'date-calendar-adjacent': day.slice(0, 7) !== month.slice(0, 7) }"
          :aria-label="formatDate(day)"
          :aria-current="day === today ? 'date' : undefined"
          :aria-pressed="day === range[activeField]"
          :tabindex="day === activeDay ? 0 : -1"
          @click="selectDate(day)"
          @keydown="onDayKey($event, day)"
        >
          {{ Number(day.slice(-2)) }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.date-range {
  position: relative;
}

.date-range-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.date-range-field {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 5px;
  color: var(--color-text-secondary);
  font-size: 13px;
}

.date-range-trigger,
.date-calendar button {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  cursor: pointer;
  touch-action: manipulation;
}

.date-range-trigger {
  min-height: var(--touch-target-min);
  padding: 3px;
  font-size: 14px;
}

.date-range-trigger[aria-invalid="true"] {
  border-color: var(--color-danger);
}

.date-range-trigger[aria-expanded="true"] {
  border-color: var(--color-primary-dark);
}

.date-range-error {
  margin-top: 5px;
  color: var(--color-text);
  font-size: 13px;
}

.date-calendar {
  position: absolute;
  z-index: 1;
  top: calc(100% + 5px);
  right: 0;
  left: 0;
  padding: 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.date-calendar-header {
  display: grid;
  grid-template-columns: var(--touch-target-min) 1fr var(--touch-target-min);
  align-items: center;
  gap: 4px;
  margin-bottom: 5px;
  font-size: 14px;
  font-weight: 600;
  text-align: center;
}

.date-calendar-header button {
  min-height: var(--touch-target-min);
  font-size: 24px;
  line-height: 1;
}

.date-calendar-days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
  text-align: center;
}

.date-calendar-weekday {
  padding: 3px 0;
  color: var(--color-text-secondary);
  font-size: 12px;
}

.date-calendar-days button {
  min-height: 38px;
  padding: 0;
  border-color: transparent;
  font-size: 14px;
}

.date-calendar-days button:hover {
  background: var(--color-bg);
}

.date-calendar-days .date-calendar-adjacent {
  color: var(--color-text-secondary);
}

.date-calendar-days [aria-current="date"] {
  border-color: var(--color-primary);
}

.date-calendar-days [aria-pressed="true"] {
  background: var(--color-primary-dark);
  color: #fff;
}
</style>
