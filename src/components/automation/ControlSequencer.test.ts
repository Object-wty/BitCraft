import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ControlSequencer from './ControlSequencer.vue'

describe('ControlSequencer', () => {
  it('alternates ACC_WRITE and PC_INC from one master clock', async () => {
    const wrapper = mount(ControlSequencer)
    expect(wrapper.get('[data-testid="sequencer-action"]').text()).toBe('ACC_WRITE')
    await wrapper.get('[data-testid="sequencer-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="sequencer-action"]').text()).toBe('PC_INC')
    await wrapper.get('[data-testid="sequencer-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="sequencer-action"]').text()).toBe('ACC_WRITE')
  })

  it('lets the zero detector replace accumulation with store and halt', async () => {
    const wrapper = mount(ControlSequencer)
    for (let count = 0; count < 6; count += 1) {
      await wrapper.get('[data-testid="sequencer-clock"]').trigger('click')
    }
    expect(wrapper.get('[data-testid="sequencer-action"]').text()).toBe('MEM_WRITE + HALT')
    await wrapper.get('[data-testid="sequencer-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="sequencer-action"]').text()).toBe('HALTED')
  })
})
