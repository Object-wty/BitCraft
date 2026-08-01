import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import RegisterBankLab from './RegisterBankLab.vue'

describe('RegisterBankLab', () => {
  it('writes only the selected byte drawer', async () => {
    const wrapper = mount(RegisterBankLab)
    await wrapper.get('[data-testid="bank-select-2"]').trigger('click')
    await wrapper.get('[data-testid="bank-write"]').trigger('click')
    const drawers = wrapper.findAll('.drawer')
    expect(drawers[2]!.text()).toContain('0x2A')
    expect(drawers[0]!.text()).toContain('0x00')
    expect(drawers[1]!.text()).toContain('0x00')
    expect(drawers[3]!.text()).toContain('0x00')
  })
})
