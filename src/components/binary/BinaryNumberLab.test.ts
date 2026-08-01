import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BinaryNumberLab from './BinaryNumberLab.vue'

describe('BinaryNumberLab', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  it('让十进制输入、二进制开关和位权等式双向联动', async () => {
    const wrapper = mount(BinaryNumberLab)
    const input = wrapper.get<HTMLInputElement>('[data-testid="decimal-input"]')

    expect(wrapper.get('[data-testid="binary-output"]').text()).toBe('0101')
    await input.setValue('13')
    expect(wrapper.get('[data-testid="binary-output"]').text()).toBe('1101')
    expect(wrapper.text()).toContain('8 + 4 + 1')

    await wrapper.get('[data-testid="main-bit-0"]').trigger('click')
    expect(input.element.value).toBe('5')
    expect(wrapper.get('[data-testid="binary-output"]').text()).toBe('0101')
    wrapper.unmount()
  })

  it('扩展为 8 位，并在切回 4 位时限制最大值', async () => {
    const wrapper = mount(BinaryNumberLab)
    await wrapper.get('[data-testid="width-8"]').trigger('click')
    await wrapper.get<HTMLInputElement>('[data-testid="decimal-input"]').setValue('42')

    expect(wrapper.get('[data-testid="binary-output"]').text()).toBe('00101010')
    await wrapper.get('[data-testid="width-4"]').trigger('click')
    expect(wrapper.get<HTMLInputElement>('[data-testid="decimal-input"]').element.value).toBe('15')
    expect(wrapper.text()).toContain('4 位最大值为 15')
    wrapper.unmount()
  })

  it('逐位演示 0111 加一变成 1000', async () => {
    const wrapper = mount(BinaryNumberLab)

    expect(wrapper.get('[data-testid="counter-output"]').text()).toContain('0111')
    await wrapper.get('[data-testid="counter-step"]').trigger('click')
    await vi.runAllTimersAsync()

    expect(wrapper.get('[data-testid="counter-output"]').text()).toContain('1000')
    expect(wrapper.text()).toContain('7 + 1 = 8')
    wrapper.unmount()
  })

  it('自动计数可以暂停，并在卸载时清理计时器', async () => {
    const wrapper = mount(BinaryNumberLab)
    const autoButton = wrapper.get('[data-testid="counter-auto"]')

    await autoButton.trigger('click')
    expect(autoButton.text()).toBe('暂停计数')
    await autoButton.trigger('click')
    expect(autoButton.text()).toBe('自动计数')
    await vi.runAllTimersAsync()
    expect(wrapper.get('[data-testid="counter-output"]').text()).toContain('1000')

    await autoButton.trigger('click')
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('通过位开关完成目标数字并进入下一题', async () => {
    const wrapper = mount(BinaryNumberLab)

    await wrapper.get('[data-testid="practice-bit-1"]').trigger('click')
    await wrapper.get('[data-testid="practice-bit-3"]').trigger('click')
    expect(wrapper.get('[data-testid="practice-value"]').text()).toContain('5')
    expect(wrapper.text()).toContain('MATCH')

    await wrapper.get('[data-testid="next-practice"]').trigger('click')
    expect(wrapper.text()).toContain('任务 2 / 3')
    expect(wrapper.get('[data-testid="practice-value"]').text()).toContain('0')

    await wrapper.get('[data-testid="width-8"]').trigger('click')
    await wrapper.get('[data-testid="practice-bit-2"]').trigger('click')
    await wrapper.get('[data-testid="practice-bit-4"]').trigger('click')
    await wrapper.get('[data-testid="practice-bit-6"]').trigger('click')
    expect(wrapper.get('[data-testid="practice-value"]').text()).toContain('42')
    expect(wrapper.text()).toContain('MATCH')
    wrapper.unmount()
  })
})
