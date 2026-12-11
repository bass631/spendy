<script setup lang="ts">
import type { ExpenseLabel } from '@/shared/api/expenseLabels'

defineProps<{ labels: ExpenseLabel[] }>()
</script>

<template>
  <ul class="expense-labels" aria-label="Лейблы расхода">
    <li v-for="label in labels" :key="label.id">{{ label.name }}</li>
  </ul>
</template>

<style scoped>
.expense-labels {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 6px;
  padding: 0;
  list-style: none;
}

.expense-labels li {
  max-width: 100%;
  padding: 3px 9px;
  border-radius: 20px;
  background: var(--color-label-bg);
  color: var(--color-primary-dark);
  font-size: 13px;
  overflow-wrap: anywhere;
}
</style>
