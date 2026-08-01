import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AutomationChallenge from './AutomationChallenge.vue'

afterEach(() => vi.useRealTimers())

describe('AutomationChallenge', () => {
  it('accepts the correct prediction after the machine stores 3C', async () => {
    const wrapper = mount(AutomationChallenge)
    await wrapper.get('[data-testid="prediction-3C"]').trigger('click')
    for (let count = 0; count < 7; count += 1) {
      await wrapper.get('[data-testid="challenge-machine-step"]').trigger('click')
    }
    expect(wrapper.get('[data-testid="challenge-acc"]').text()).toContain('3C')
    expect(wrapper.get('[data-testid="automation-challenge-status"]').text()).toContain('MISSION COMPLETE')
  })

  it('pauses automatic execution and clears its timer on unmount', async () => {
    vi.useFakeTimers()
    const wrapper = mount(AutomationChallenge)
    await wrapper.get('[data-testid="challenge-machine-run"]').trigger('click')
    await vi.advanceTimersByTimeAsync(720)
    await wrapper.get('[data-testid="challenge-machine-run"]').trigger('click')
    const clockText = wrapper.text()
    await vi.advanceTimersByTimeAsync(720)
    expect(wrapper.text()).toBe(clockText)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
