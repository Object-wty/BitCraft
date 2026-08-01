import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import FlashlightSimulator from './FlashlightSimulator.vue'

describe('FlashlightSimulator', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-07-26T00:00:00Z'))
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  it('自动播放 SOS 并逐步显示接收结果', async () => {
    const wrapper = mount(FlashlightSimulator)

    await wrapper.get('[data-testid="start-button"]').trigger('click')
    expect(wrapper.text()).toContain('信号传输中')
    expect(wrapper.get('[data-testid="transmitted-output"]').text()).toBe('S')

    await vi.runAllTimersAsync()

    expect(wrapper.get('[data-testid="receiver-output"]').text()).toBe('SOS')
    expect(wrapper.get('[data-testid="transmitted-output"]').text()).toBe('SOS')
    expect(wrapper.text()).toContain('传输完成')
    wrapper.unmount()
  })

  it('展示完整的 26 个字母和 10 个数字摩尔斯对照表', () => {
    const wrapper = mount(FlashlightSimulator)

    expect(wrapper.findAll('[data-testid="morse-letter-cell"]')).toHaveLength(26)
    expect(wrapper.findAll('[data-testid="morse-digit-cell"]')).toHaveLength(10)
    expect(wrapper.text()).toContain('A')
    expect(wrapper.text()).toContain('Z')
    expect(wrapper.text()).toContain('—————')
    wrapper.unmount()
  })

  it('可以暂停、继续并重置自动播放', async () => {
    const wrapper = mount(FlashlightSimulator)

    await wrapper.get('[data-testid="start-button"]').trigger('click')
    await vi.advanceTimersByTimeAsync(100)
    await wrapper.get('[data-testid="pause-button"]').trigger('click')
    expect(wrapper.text()).toContain('传输已暂停')

    await vi.advanceTimersByTimeAsync(5000)
    expect(wrapper.get('[data-testid="receiver-output"]').text()).toBe('···')

    await wrapper.get('[data-testid="pause-button"]').trigger('click')
    expect(wrapper.text()).toContain('信号传输中')
    await wrapper.get('[data-testid="reset-button"]').trigger('click')
    expect(wrapper.get('[data-testid="receiver-output"]').text()).toBe('···')
    wrapper.unmount()
  })

  it('把短按手动按钮识别为点并解码为 E', async () => {
    const wrapper = mount(FlashlightSimulator)
    const modeButtons = wrapper.findAll('[role="tab"]')
    await modeButtons[1]!.trigger('click')

    const trigger = wrapper.get('[data-testid="manual-button"]')
    await trigger.trigger('pointerdown')
    await vi.advanceTimersByTimeAsync(120)
    await trigger.trigger('pointerup')

    expect(wrapper.get('[data-testid="manual-symbols"]').text()).toBe('.')
    await vi.advanceTimersByTimeAsync(960)
    expect(wrapper.get('[data-testid="receiver-output"]').text()).toBe('E')
    expect(wrapper.get('[data-testid="transmitted-output"]').text()).toBe('E')
    wrapper.unmount()
  })

  it('支持用空格键发出长闪', async () => {
    const wrapper = mount(FlashlightSimulator)
    const modeButtons = wrapper.findAll('[role="tab"]')
    await modeButtons[1]!.trigger('click')

    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
    await vi.advanceTimersByTimeAsync(700)
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))
    await vi.advanceTimersByTimeAsync(960)

    expect(wrapper.get('[data-testid="receiver-output"]').text()).toBe('T')
    wrapper.unmount()
  })
})
