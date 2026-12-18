import client from './client'

export interface ExpenseLabelDraft {
  id?: string
  name: string
}

export interface ExpenseLabel extends ExpenseLabelDraft {
  id: string
}

export interface ExpenseLabelFields {
  labelIds?: string[]
  newLabelNames?: string[]
}

export function fetchPopularExpenseLabels(categoryId: string, signal: AbortSignal) {
  return client.get<ExpenseLabel[]>('/expense-labels/popular', { params: { categoryId }, signal })
}

export function fetchExpenseLabels(categoryId: string, query: string, signal: AbortSignal) {
  return client.get<ExpenseLabel[]>('/expense-labels', { params: { categoryId, q: query }, signal })
}

export function expenseLabelFields(labels: ExpenseLabelDraft[]): ExpenseLabelFields {
  const labelIds: string[] = []
  const newLabelNames: string[] = []
  for (const label of labels) {
    if (label.id) labelIds.push(label.id)
    else newLabelNames.push(label.name)
  }
  return { labelIds, newLabelNames }
}
