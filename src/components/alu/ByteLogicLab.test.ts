import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ByteLogicLab from './ByteLogicLab.vue'

describe('ByteLogicLab', () => {
  it('applies AND, XOR and OR independently to all eight columns', async () => {
    const wrapper = mount(ByteLogicLab)
    expect(wrapper.get('[data-testid="byte-logic-result"]').text()).toContain('0A')
    await wrapper.get('[data-testid="byte-logic-xor"]').trigger('click')
    expect(wrapper.get('[data-testid="byte-logic-result"]').text()).toContain('A5')
    await wrapper.get('[data-testid="byte-logic-or"]').trigger('click')
    expect(wrapper.get('[data-testid="byte-logic-result"]').text()).toContain('AF')
  })
})
