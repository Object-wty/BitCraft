import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AluMachine from './AluMachine.vue'

describe('AluMachine', () => {
  it('selects one of eight parallel function lanes with three bits', async () => {
    const wrapper = mount(AluMachine)
    expect(wrapper.get('[data-testid="alu-live-result"]').text()).toContain('39')
    await wrapper.get('[data-testid="alu-function-bit-0"]').trigger('click')
    expect(wrapper.get('[data-testid="alu-live-result"]').text()).toContain('0A')
    expect(wrapper.findAll('.parallel-lanes article.selected')).toHaveLength(1)
    expect(wrapper.find('.parallel-lanes article.selected').text()).toContain('AND')
  })

  it('saves normal results but compare only updates flags', async () => {
    const wrapper = mount(AluMachine)
    await wrapper.get('[data-testid="alu-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="alu-acc"]').text()).toContain('39')

    await wrapper.get('[data-testid="alu-b-2A"]').trigger('click')
    await wrapper.get('[data-testid="alu-operation-compare"]').trigger('click')
    await wrapper.get('[data-testid="alu-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="alu-acc"]').text()).toContain('39')
    expect(wrapper.get('[data-testid="alu-flag-zero"]').text()).toBe('1')
    expect(wrapper.text()).toContain('ACC HELD')
  })
})
