import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import ExpenseLabelPicker from '@/features/tracking/components/ExpenseLabelPicker.vue'
import client from '@/shared/api/client'
import type { ExpenseLabelDraft } from '@/shared/api/expenseLabels'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn() } }))
const get = vi.mocked(client.get)
const cafe = { id: '1', name: 'Кафе' }

function mountPicker() {
  const wrapper = mount(ExpenseLabelPicker, {
    props: {
      categoryId: 'food',
      showPopular: true,
      modelValue: [],
      'onUpdate:modelValue': (value: ExpenseLabelDraft[]) => { wrapper.setProps({ modelValue: value }) },
    },
  })
  return wrapper
}

afterEach(() => {
  get.mockReset()
  vi.useRealTimers()
})

it('toggles popular labels and reflects search selections without duplicates', async () => {
  vi.useFakeTimers()
  get.mockResolvedValue({ data: [cafe] })
  const wrapper = mountPicker()
  await flushPromises()
  expect(get).toHaveBeenCalledWith('/expense-labels/popular', expect.objectContaining({ params: { categoryId: 'food' } }))
  expect(wrapper.find('label').exists()).toBe(false)
  const button = wrapper.get('[aria-pressed]')
  await button.trigger('click')
  expect(wrapper.props('modelValue')).toEqual([cafe])
  await button.trigger('click')
  expect(wrapper.props('modelValue')).toEqual([])
  await wrapper.get('input').setValue('Кафе')
  await vi.advanceTimersByTimeAsync(200)
  await wrapper.get('.label-option').trigger('click')
  expect(button.attributes('aria-pressed')).toBe('true')
  expect(wrapper.findAll('.selected-label')).toHaveLength(1)
  await button.trigger('click')
  expect(wrapper.props('modelValue')).toEqual([])
  wrapper.unmount()
})

it('allows creating a label even when suggestions fail', async () => {
  vi.useFakeTimers()
  get.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ data: [] })
  const wrapper = mountPicker()
  await flushPromises()
  await wrapper.get('input').setValue('Обед')
  await vi.advanceTimersByTimeAsync(200)
  await wrapper.get('.label-create').trigger('click')
  expect(wrapper.props('modelValue')).toEqual([{ name: 'Обед' }])
  wrapper.unmount()
})
