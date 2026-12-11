<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import type { StatisticsReport } from '@/shared/api/statistics'

const emit = defineEmits<{
  export: [report: StatisticsReport]
}>()

const open = ref(false)
const container = ref<HTMLDivElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)

function closeOnOutsideClick(event: PointerEvent) {
  if (event.target instanceof Node && !container.value?.contains(event.target)) {
    open.value = false
  }
}

function closeOnFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !container.value?.contains(event.relatedTarget)) {
    open.value = false
  }
}

function closeAndFocusTrigger() {
  if (!open.value) return
  open.value = false
  trigger.value?.focus()
}

function selectReport(report: StatisticsReport) {
  closeAndFocusTrigger()
  emit('export', report)
}

onMounted(() => document.addEventListener('pointerdown', closeOnOutsideClick))
onUnmounted(() => document.removeEventListener('pointerdown', closeOnOutsideClick))
</script>

<template>
  <div
    ref="container"
    class="export-button"
    @focusout="closeOnFocusOut"
    @keydown.esc="closeAndFocusTrigger"
  >
    <button
      ref="trigger"
      type="button"
      class="btn-icon"
      title="Выгрузить в XLSX"
      aria-controls="statistics-export-options"
      :aria-expanded="open"
      @click="open = !open"
    >
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <path d="M11 2v12M7 10l4 4 4-4M4 16v2a1 1 0 001 1h12a1 1 0 001-1v-2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>
    <div v-show="open" id="statistics-export-options" class="export-options">
      <button type="button" @click="selectReport('summary')">Общий</button>
      <button type="button" @click="selectReport('detailed')">Расширенный</button>
    </div>
  </div>
</template>

<style scoped>
.export-button {
  position: relative;
}

.export-options {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 20;
  min-width: max-content;
  padding: 4px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.export-options button {
  display: block;
  width: 100%;
  min-height: var(--touch-target-min);
  padding: 8px 12px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.export-options button:hover {
  background: var(--color-bg);
}
</style>
