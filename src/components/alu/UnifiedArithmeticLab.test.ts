import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import UnifiedArithmeticLab from './UnifiedArithmeticLab.vue'

describe('UnifiedArithmeticLab', () => {
  it('uses the same adder for addition and inverted-B subtraction', async () => {
    const wrapper = mount(UnifiedArithmeticLab)
    expect(wrapper.get('[data-testid="arithmetic-result"]').text()).toContain('02')
    expect(wrapper.text()).toContain('NOT B')
    await wrapper.get('[data-testid="arithmetic-add"]').trigger('click')
    expect(wrapper.get('[data-testid="arithmetic-result"]').text()).toContain('08')
    expect(wrapper.text()).toContain('B 原样通过')
  })

  it('uses borrow input only for SBB', async () => {
    const wrapper = mount(UnifiedArithmeticLab)
    await wrapper.get('[data-testid="arithmetic-sbb"]').trigger('click')
    await wrapper.get('[data-testid="arithmetic-carry-in"]').trigger('click')
    expect(wrapper.get('[data-testid="arithmetic-result"]').text()).toContain('01')
    expect(wrapper.text()).toContain('1 − BORROW IN')
  })
})
