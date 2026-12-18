<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { fetchExpenseLabels, fetchPopularExpenseLabels } from '@/shared/api/expenseLabels'
import type { ExpenseLabel, ExpenseLabelDraft } from '@/shared/api/expenseLabels'

const props = defineProps<{ categoryId: string, disabled?: boolean, showPopular?: boolean }>()
const labels = defineModel<ExpenseLabelDraft[]>({ required: true })

const id = useId()
const picker = ref<HTMLDivElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const options = ref<HTMLDivElement | null>(null)
const search = ref('')
const open = ref(false)
const loading = ref(false)
const failed = ref(false)
const retry = ref(0)
const results = ref<ExpenseLabel[]>([])
const query = computed(() => search.value.trim())
const normalize = (name: string) => name.toLowerCase()
const selectedNames = computed(() => new Set(labels.value.map((label) => normalize(label.name))))
const popular = ref<ExpenseLabel[]>([])
const otherSelected = computed(() => labels.value.filter((label) =>
  !popular.value.some((item) => normalize(item.name) === normalize(label.name))))

watch([() => props.categoryId, () => props.showPopular], async ([categoryId, enabled], _, onCleanup) => {
  popular.value = []
  if (!enabled || !categoryId) return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    const { data } = await fetchPopularExpenseLabels(categoryId, controller.signal)
    if (!controller.signal.aborted) popular.value = data
  } catch {
    // Search remains available if suggestions cannot be loaded.
  }
}, { immediate: true })

const available = computed(() => results.value.filter((label) => !selectedNames.value.has(normalize(label.name))))
const exactMatch = computed(() => results.value.find((label) => normalize(label.name) === normalize(query.value)))
const canCreate = computed(() => query.value && !loading.value && !failed.value &&
  !exactMatch.value && !selectedNames.value.has(normalize(query.value)))

watch([() => props.categoryId, open, query, retry], ([categoryId, isOpen, name], _, onCleanup) => {
  if (!categoryId || !isOpen) return
  results.value = []
  failed.value = false
  loading.value = true
  const controller = new AbortController()
  const timer = setTimeout(async () => {
    try {
      const { data } = await fetchExpenseLabels(categoryId, name, controller.signal)
      if (!controller.signal.aborted) results.value = data
    } catch {
      if (!controller.signal.aborted) failed.value = true
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }, name ? 180 : 0)
  onCleanup(() => {
    clearTimeout(timer)
    controller.abort()
  })
})

function choose(label: ExpenseLabelDraft) {
  if (selectedNames.value.has(normalize(label.name))) return
  labels.value = [...labels.value, label]
  search.value = ''
  input.value?.focus()
  open.value = false
}

function togglePopular(label: ExpenseLabel) {
  open.value = false
  const selected = labels.value.find((item) => normalize(item.name) === normalize(label.name))
  if (selected) remove(selected)
  else labels.value = [...labels.value, label]
}

function remove(label: ExpenseLabelDraft) {
  labels.value = labels.value.filter((item) => item !== label)
}

function acceptQuery() {
  if (!open.value || loading.value || failed.value) return
  if (exactMatch.value) choose(exactMatch.value)
  else if (canCreate.value) choose({ name: query.value })
}

async function focusOptions() {
  open.value = true
  await nextTick()
  options.value?.querySelector('button')?.focus()
}

function closeWithEscape(event: KeyboardEvent) {
  if (!open.value) return
  event.stopPropagation()
  input.value?.focus()
  open.value = false
}

function closeOnFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !picker.value?.contains(event.relatedTarget)) open.value = false
}

function closeOnOutsideClick(event: PointerEvent) {
  if (event.target instanceof Node && !picker.value?.contains(event.target)) open.value = false
}

onMounted(() => document.addEventListener('pointerdown', closeOnOutsideClick))
onUnmounted(() => document.removeEventListener('pointerdown', closeOnOutsideClick))
</script>

<template>
  <div ref="picker" class="label-picker" @keydown.esc="closeWithEscape" @focusout="closeOnFocusOut">
    <label v-if="!showPopular" :for="id">Лейблы</label>
    <div v-if="popular.length" class="selected-labels" role="group" aria-label="Частые лейблы">
      <button
        v-for="label in popular"
        :key="label.id"
        type="button"
        class="selected-label"
        :aria-pressed="selectedNames.has(normalize(label.name))"
        :disabled="disabled"
        @click="togglePopular(label)"
      >
        {{ label.name }}
      </button>
    </div>
    <div v-if="otherSelected.length" class="selected-labels" role="group" aria-label="Выбранные лейблы">
      <button
        v-for="label in otherSelected"
        :key="label.id ?? label.name"
        type="button"
        class="selected-label"
        :aria-label="'Убрать лейбл «' + label.name + '»'"
        :disabled="disabled"
        @click="remove(label)"
      >
        {{ label.name }} <span aria-hidden="true">×</span>
      </button>
    </div>
    <div class="label-search">
      <input
        :id="id"
        ref="input"
        v-model="search"
        type="text"
        maxlength="60"
        :aria-label="showPopular ? 'Найти или создать лейбл' : undefined"
        placeholder="Найти или создать лейбл"
        autocomplete="off"
        :aria-controls="id + '-options'"
        :disabled="disabled"
        @focus="open = true"
        @click="open = true"
        @input="open = true"
        @keydown.enter.prevent="acceptQuery"
        @keydown.down.prevent="focusOptions"
      />
    </div>
    <div
      v-show="open && !disabled"
      :id="id + '-options'"
      ref="options"
      class="label-options"
      role="group"
      aria-label="Варианты лейблов"
    >
      <p v-if="loading" class="label-message" role="status">Загрузка…</p>
      <template v-else-if="failed">
        <p class="label-message" role="status">Не удалось загрузить лейблы</p>
        <button type="button" class="label-option label-create" @click="retry++">Повторить</button>
      </template>
      <template v-else>
        <button v-for="label in available" :key="label.id" type="button" class="label-option" @click="choose(label)">
          {{ label.name }}
        </button>
        <button v-if="canCreate" type="button" class="label-option label-create" @click="choose({ name: query })">
          + Создать «{{ query }}»
        </button>
        <p v-else-if="!available.length" class="label-message" role="status">
          {{ query ? 'Лейбл уже выбран' : 'Введите название, чтобы найти или создать лейбл' }}
        </p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.label-picker {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font-size: 14px;
}

.label-picker > label {
  font-weight: 600;
}

.selected-labels {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.selected-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  min-height: 32px;
  padding: 3px 10px;
  border: 1px solid transparent;
  border-radius: 20px;
  background: var(--color-label-bg);
  color: var(--color-primary-dark);
  font-size: 13px;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.selected-label[aria-pressed="false"] {
  background: var(--color-surface);
  border-color: var(--color-border);
  color: var(--color-text);
}

.selected-label[aria-pressed="true"] {
  border-color: var(--color-primary);
  font-weight: 600;
}

.selected-label:hover:not(:disabled) {
  border-color: var(--color-primary);
}

.selected-label span {
  flex: none;
  font-size: 17px;
}

.label-search input {
  width: 100%;
  min-height: var(--touch-target-min);
  padding: 9px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 16px;
}

.label-options {
  max-height: 180px;
  overflow-y: auto;
  padding: 3px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.label-option {
  display: block;
  width: 100%;
  min-height: var(--touch-target-min);
  padding: 7px 10px;
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: inherit;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.label-option:hover {
  background: var(--color-bg);
}

.label-create {
  color: var(--color-primary-dark);
  font-weight: 600;
}

.label-message {
  padding: 8px 10px;
  color: var(--color-text-secondary);
}

@media (pointer: coarse) {
  .selected-label {
    min-height: var(--touch-target-min);
  }
}
</style>
