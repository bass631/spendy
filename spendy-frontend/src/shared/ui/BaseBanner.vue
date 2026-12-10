<script setup lang="ts">
defineProps<{
  message: string
  variant?: 'warning' | 'danger'
}>()
</script>

<template>
  <div class="base-banner" :class="`base-banner--${variant ?? 'warning'}`" role="alert">
    {{ message }}
  </div>
</template>

<style scoped>
.base-banner {
  width: 100%;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  font-size: 14px;
  line-height: 1.4;
  text-align: center;
}

.base-banner--warning {
  background: var(--color-warning-bg);
  border-color: var(--color-warning);
  color: var(--color-text);
}

.base-banner--danger {
  background: var(--color-danger-bg);
  border-color: var(--color-danger);
  color: var(--color-text);
}
</style>
