import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TelegraphRelaySimulator from './TelegraphRelaySimulator.vue'

describe('TelegraphRelaySimulator', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-07-26T00:00:00Z'))
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  it('自动发送 RELAY，并在发送时驱动继电器动画状态', async () => {
    const wrapper = mount(TelegraphRelaySimulator)

    await wrapper.get('[data-testid="telegraph-start-button"]').trigger('click')
    expect(wrapper.get('.relay-scene').classes()).toContain('energized')
    expect(wrapper.get('[data-testid="telegraph-output"]').text()).toBe('R')

    await vi.runAllTimersAsync()

    expect(wrapper.get('[data-testid="telegraph-output"]').text()).toBe('RELAY')
    expect(wrapper.text()).toContain('传输完成')
    wrapper.unmount()
  })

  it('手动短按电键后解码为 E', async () => {
    const wrapper = mount(TelegraphRelaySimulator)
    await wrapper.findAll('[role="tab"]')[1]!.trigger('click')

    const key = wrapper.get('[data-testid="manual-telegraph-key"]')
    await key.trigger('pointerdown')
    expect(wrapper.get('.relay-scene').classes()).toContain('energized')
    await vi.advanceTimersByTimeAsync(120)
    await key.trigger('pointerup')
    await vi.advanceTimersByTimeAsync(960)

    expect(wrapper.get('[data-testid="telegraph-output"]').text()).toBe('E')
    wrapper.unmount()
  })

  it('复用完整摩尔斯对照表并提供声音开关', async () => {
    const wrapper = mount(TelegraphRelaySimulator)

    expect(wrapper.findAll('[data-testid="morse-letter-cell"]')).toHaveLength(26)
    expect(wrapper.findAll('[data-testid="morse-digit-cell"]')).toHaveLength(10)

    const soundButton = wrapper.get('.sound-toggle')
    expect(soundButton.attributes('aria-pressed')).toBe('true')
    await soundButton.trigger('click')
    expect(soundButton.attributes('aria-pressed')).toBe('false')
    wrapper.unmount()
  })
})
