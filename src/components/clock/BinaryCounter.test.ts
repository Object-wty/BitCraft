import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BinaryCounter from './BinaryCounter.vue'

describe('BinaryCounter', () => {
  afterEach(() => vi.useRealTimers())

  it('每个 CLOCK 上升沿加一并在 15 后回到 0', async () => {
    const wrapper = mount(BinaryCounter)
    const step = wrapper.get('[data-testid="counter-step"]')

    await step.trigger('click')
    expect(wrapper.get('[data-testid="counter-binary"]').text()).toContain('0001')
    expect(wrapper.get('[data-testid="counter-decimal"]').text()).toContain('1')

    for (let count=0;count<15;count+=1) await step.trigger('click')
    expect(wrapper.get('[data-testid="counter-binary"]').text()).toContain('0000')
    expect(wrapper.text()).toContain('1111 → 0000')
  })

  it('自动计数可暂停并在卸载时清理', async () => {
    vi.useFakeTimers()
    const wrapper = mount(BinaryCounter)
    await wrapper.get('[data-testid="counter-auto"]').trigger('click')
    vi.advanceTimersByTime(1200)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-testid="counter-decimal"]').text()).toContain('2')
    await wrapper.get('[data-testid="counter-auto"]').trigger('click')
    vi.advanceTimersByTime(1200)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-testid="counter-decimal"]').text()).toContain('2')
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

