import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AddressDecoderLab from './AddressDecoderLab.vue'

describe('AddressDecoderLab', () => {
  it('keeps exactly one decoder line selected', async () => {
    const wrapper = mount(AddressDecoderLab)
    expect(wrapper.findAll('[data-testid^="select-line-"]')).toHaveLength(16)
    expect(wrapper.findAll('[data-testid^="select-line-"].active')).toHaveLength(1)
    expect(wrapper.get('[data-testid="select-line-10"]').classes()).toContain('active')

    await wrapper.get('[data-testid="decoder-bit-0"]').trigger('click')
    expect(wrapper.findAll('[data-testid^="select-line-"].active')).toHaveLength(1)
    expect(wrapper.get('[data-testid="select-line-2"]').classes()).toContain('active')
  })

  it('shows 2, 4, 8 and 16 destinations as address width grows', async () => {
    const wrapper = mount(AddressDecoderLab)
    for (const [width, count] of [[1, 2], [2, 4], [3, 8], [4, 16]] as const) {
      await wrapper.get(`[data-testid="decoder-width-${width}"]`).trigger('click')
      expect(wrapper.findAll('[data-testid^="select-line-"]')).toHaveLength(count)
    }
  })
})
