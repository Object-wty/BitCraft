import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AutomaticMachine from './AutomaticMachine.vue'

afterEach(() => {
  vi.useRealTimers()
})

describe('AutomaticMachine', () => {
  it('completes the default program in seven clock pulses', async () => {
    const wrapper = mount(AutomaticMachine)
    for (let count = 0; count < 7; count += 1) {
      await wrapper.get('[data-testid="machine-step"]').trigger('click')
    }
    expect(wrapper.get('[data-testid="machine-phase"]').text()).toBe('HALTED')
    expect(wrapper.get('[data-testid="machine-acc"]').text()).toContain('0F')
    expect((wrapper.get('[data-testid="machine-memory-3"]').element as HTMLInputElement).value).toBe('0F')
    expect(wrapper.get('[data-testid="machine-status"]').text()).toContain('COMPLETE')
  })

  it('distinguishes reset, replay and restore', async () => {
    const wrapper = mount(AutomaticMachine)
    for (let count = 0; count < 7; count += 1) await wrapper.get('[data-testid="machine-step"]').trigger('click')
    await wrapper.get('[data-testid="machine-reset"]').trigger('click')
    expect(wrapper.get('[data-testid="machine-acc"]').text()).toContain('00')
    expect((wrapper.get('[data-testid="machine-memory-3"]').element as HTMLInputElement).value).toBe('0F')
    await wrapper.get('[data-testid="machine-replay"]').trigger('click')
    expect((wrapper.get('[data-testid="machine-memory-3"]').element as HTMLInputElement).value).toBe('00')
    await wrapper.get('[data-testid="machine-memory-0"]').setValue('09')
    expect((wrapper.get('[data-testid="machine-memory-0"]').element as HTMLInputElement).value).toBe('09')
    await wrapper.get('[data-testid="machine-restore"]').trigger('click')
    expect((wrapper.get('[data-testid="machine-memory-0"]').element as HTMLInputElement).value).toBe('03')
  })

  it('auto-runs, halts and clears its timer on unmount', async () => {
    vi.useFakeTimers()
    const wrapper = mount(AutomaticMachine)
    await wrapper.get('[data-testid="machine-run"]').trigger('click')
    await vi.advanceTimersByTimeAsync(7 * 440)
    expect(wrapper.get('[data-testid="machine-phase"]').text()).toBe('HALTED')
    expect(vi.getTimerCount()).toBe(0)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('pauses automatic execution and cancels it when memory is edited', async () => {
    vi.useFakeTimers()
    const wrapper = mount(AutomaticMachine)
    await wrapper.get('[data-testid="machine-run"]').trigger('click')
    await vi.advanceTimersByTimeAsync(440)
    await wrapper.get('[data-testid="machine-run"]').trigger('click')
    const pausedAccumulator = wrapper.get('[data-testid="machine-acc"]').text()
    await vi.advanceTimersByTimeAsync(880)
    expect(wrapper.get('[data-testid="machine-acc"]').text()).toBe(pausedAccumulator)

    await wrapper.get('[data-testid="machine-run"]').trigger('click')
    await wrapper.get('[data-testid="machine-memory-0"]').setValue('09')
    expect(vi.getTimerCount()).toBe(0)
    expect(wrapper.get('[data-testid="machine-pc"]').text()).toContain('PC=0')
    expect(wrapper.get('[data-testid="machine-acc"]').text()).toContain('00')
    wrapper.unmount()
  })

  it('rejects invalid memory edits', async () => {
    const wrapper = mount(AutomaticMachine)
    await wrapper.get('[data-testid="machine-memory-0"]').setValue('GG')
    expect(wrapper.text()).toContain('请输入 00 到 FF')
    expect(wrapper.get('[data-testid="machine-acc"]').text()).toContain('00')
  })
})
