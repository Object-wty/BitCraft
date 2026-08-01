import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ManualController from './ManualController.vue'

describe('ManualController', () => {
  it('rejects the wrong control pulse without changing state', async () => {
    const wrapper = mount(ManualController)
    await wrapper.get('[data-testid="manual-next"]').trigger('click')
    expect(wrapper.get('[data-testid="manual-feedback"]').text()).toContain('CONTROL REJECTED')
    expect(wrapper.get('[data-testid="manual-acc"]').text()).toContain('ACC=0')
  })

  it('lets a human execute the seven correct control pulses', async () => {
    const wrapper = mount(ManualController)
    for (const selector of [
      'manual-accumulate', 'manual-next',
      'manual-accumulate', 'manual-next',
      'manual-accumulate', 'manual-next',
      'manual-store',
    ]) {
      await wrapper.get(`[data-testid="${selector}"]`).trigger('click')
    }
    expect(wrapper.get('[data-testid="manual-acc"]').text()).toContain('ACC=15')
    expect(wrapper.get('[data-testid="manual-feedback"]').text()).toContain('MACHINE HALTED')
    expect(wrapper.text()).toContain('0x0F')
  })
})
