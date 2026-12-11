import client from './client'

export interface CategoryStat {
  categoryId: string
  categoryName: string
  total: number
  count: number
}

export interface StatisticsResponse {
  totalAmount: number
  categoryStats: CategoryStat[]
}

export interface StatisticsQuery {
  period: 'day' | 'week' | 'month' | 'year' | 'custom'
  from?: string
  to?: string
}

export type StatisticsReport = 'summary' | 'detailed'

export function fetchStatistics(query: StatisticsQuery, signal?: AbortSignal) {
  return client.get<StatisticsResponse>('/statistics', { params: query, signal })
}

export function exportStatistics(query: StatisticsQuery, report: StatisticsReport) {
  const path = report === 'detailed' ? '/statistics/export/detailed' : '/statistics/export'
  return client.get<Blob>(path, {
    params: query,
    responseType: 'blob',
  })
}
