import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ClockBasics from './ClockBasics.vue'

describe('ClockBasics', () => {
  afterEach(() => vi.useRealTimers())

  it('单步产生上升沿和下降沿', async () => {
    const wrapper = mount(ClockBasics)
    const step = wrapper.get('[data-testid="clock-step"]')
    await step.trigger('click')
    expect(wrapper.text()).toContain('CLK=1')
    expect(wrapper.text()).toContain('已经发生的 ↑ 数量')
    await step.trigger('click')
    expect(wrapper.text()).toContain('CLK=0')
  })

  it('对比锁存器持续跟随和触发器只在上升沿采样', async () => {
    const wrapper = mount(ClockBasics)
    await wrapper.get('[data-testid="compare-data"]').trigger('click')
    expect(wrapper.get('[data-testid="latch-q"]').text()).toBe('0')
    expect(wrapper.get('[data-testid="flipflop-q"]').text()).toBe('0')

    await wrapper.get('[data-testid="compare-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="latch-q"]').text()).toBe('1')
    expect(wrapper.get('[data-testid="flipflop-q"]').text()).toBe('1')

    await wrapper.get('[data-testid="compare-data"]').trigger('click')
    expect(wrapper.get('[data-testid="latch-q"]').text()).toBe('0')
    expect(wrapper.get('[data-testid="flipflop-q"]').text()).toBe('1')
    expect(wrapper.get('[data-testid="comparison-message"]').text()).toContain('触发器 Q=1 已完成本次上升沿采样')
  })

  it('用主从锁存器在上升沿转移数据', async () => {
    const wrapper = mount(ClockBasics)
    await wrapper.get('[data-testid="master-data"]').trigger('click')
    expect(wrapper.get('[data-testid="master-q"]').text()).toBe('0')
    await wrapper.get('[data-testid="master-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="master-q"]').text()).toBe('1')
    await wrapper.get('[data-testid="master-data"]').trigger('click')
    expect(wrapper.get('[data-testid="master-q"]').text()).toBe('1')
  })

  it('自动时钟可暂停并在卸载时清理', async () => {
    vi.useFakeTimers()
    const wrapper = mount(ClockBasics)
    await wrapper.get('[data-testid="clock-auto"]').trigger('click')
    vi.advanceTimersByTime(1040)
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('暂停时钟')
    await wrapper.get('[data-testid="clock-auto"]').trigger('click')
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
