import { ref } from 'vue'
import { useTrackingStore } from '@/features/tracking/store/trackingStore'
import type { AddExpenseRequest } from '@/shared/api/expenses'

export function useAddExpense() {
  const store = useTrackingStore()
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function addExpense(expense: AddExpenseRequest) {
    loading.value = true
    error.value = null
    try {
      await store.addExpense(expense)
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Ошибка при добавлении расхода'
      return false
    } finally {
      loading.value = false
    }
  }

  return { loading, error, addExpense }
}
