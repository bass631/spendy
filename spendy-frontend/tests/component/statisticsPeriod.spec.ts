import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders } from 'axios'
import type { AxiosResponse } from 'axios'
import { createPinia } from 'pinia'
import { ref } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import StatisticsView from '@/features/statistics/components/StatisticsView.vue'
import { todayInMoscow } from '@/features/statistics/statisticsPeriod'
import { exportStatistics, fetchStatistics } from '@/shared/api/statistics'
import type { StatisticsReport, StatisticsResponse } from '@/shared/api/statistics'
import { fetchExpenses } from '@/shared/api/expenses'

vi.mock('@/shared/api/statistics', () => ({
  fetchStatistics: vi.fn(),
  exportStatistics: vi.fn(),
}))
vi.mock('@/shared/api/expenses', () => ({ fetchExpenses: vi.fn() }))

function response<T>(data: T, headers: AxiosResponse['headers'] = {}): AxiosResponse<T> {
  return { data, headers, status: 200, statusText: 'OK', config: { headers: new AxiosHeaders() } }
}

afterEach(() => {
  vi.resetAllMocks()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('applies each date on click and uses the completed range for statistics and exports', async () => {
  vi.mocked(fetchStatistics).mockResolvedValue(response({
    totalAmount: 125,
    categoryStats: [{ categoryId: 'transport', categoryName: 'Транспорт', total: 125, count: 1 }],
  }))
  vi.mocked(fetchExpenses).mockResolvedValue(response({
    content: [], totalElements: 0, totalPages: 0, number: 0, last: true,
  }))
  vi.mocked(exportStatistics).mockResolvedValue(response(new Blob(), {
    'content-disposition': 'attachment; filename="statistics.xlsx"',
  }))
  vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:statistics'), revokeObjectURL: vi.fn() })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const exportRequest = ref<{ report: StatisticsReport } | null>(null)
  const wrapper = mount(StatisticsView, {
    attachTo: document.body,
    global: {
      plugins: [createPinia()],
      provide: { exportRequest },
      stubs: { StatisticsChart: true },
    },
  })

  try {
    await flushPromises()
    const tabs = () => wrapper.findAll('.period-tab')
    expect(tabs().map((button) => button.text())).toEqual(['День', 'Неделя', 'Месяц', 'Год', 'Период'])
    expect(wrapper.find('.period-navigation').exists()).toBe(true)
    await tabs()[4].trigger('click')
    expect(wrapper.find('.period-navigation').exists()).toBe(false)

    vi.mocked(fetchStatistics).mockClear()
    const month = todayInMoscow().slice(0, 7)
    const from = month + '-04'
    const to = month + '-18'
    await wrapper.get('[data-field="from"]').trigger('click')
    await wrapper.get(`[data-date="${from}"]`).trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.get('[data-field="from"]').text()).toBe(from.split('-').reverse().join('.'))
    expect(fetchStatistics).not.toHaveBeenCalled()

    await wrapper.get('[data-field="to"]').trigger('click')
    await wrapper.get(`[data-date="${to}"]`).trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    const query = { period: 'custom', from, to }
    expect(fetchStatistics).toHaveBeenCalledTimes(1)
    expect(fetchStatistics).toHaveBeenCalledWith(query, expect.any(AbortSignal))

    await flushPromises()
    await wrapper.findAll('.mode-btn')[1].trigger('click')
    await wrapper.get('.stat-row').trigger('click')
    expect(fetchExpenses).toHaveBeenCalledWith(expect.objectContaining({ categoryId: 'transport', ...query }))

    for (const report of ['summary', 'detailed'] as const) {
      exportRequest.value = { report }
      await flushPromises()
      expect(exportStatistics).toHaveBeenLastCalledWith(query, report)
    }

    await tabs()[0].trigger('click')
    expect(wrapper.find('.date-range').exists()).toBe(false)
    expect(wrapper.find('.period-navigation').exists()).toBe(true)
    await tabs()[4].trigger('click')
    expect(wrapper.get('[data-field="to"]').text()).toBe(to.split('-').reverse().join('.'))
  } finally {
    wrapper.unmount()
  }
})

it('does not display a late response from the previous period', async () => {
  let resolveMonth!: (value: AxiosResponse<StatisticsResponse>) => void
  const oldResponse = new Promise<AxiosResponse<StatisticsResponse>>((resolve) => { resolveMonth = resolve })
  vi.mocked(fetchStatistics).mockReturnValueOnce(oldResponse)
    .mockResolvedValueOnce(response({ totalAmount: 50, categoryStats: [] }))
  const wrapper = mount(StatisticsView, {
    global: { plugins: [createPinia()], stubs: { StatisticsChart: true } },
  })

  try {
    const monthSignal = vi.mocked(fetchStatistics).mock.calls[0][1]
    await wrapper.findAll('.period-tab')[0].trigger('click')
    await flushPromises()
    expect(monthSignal?.aborted).toBe(true)
    resolveMonth(response({ totalAmount: 100, categoryStats: [] }))
    await flushPromises()
    expect(wrapper.get('.statistics-total').text()).toContain('50.00')
  } finally {
    wrapper.unmount()
  }
})
