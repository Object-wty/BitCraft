import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ByteHexLab from './ByteHexLab.vue'

describe('ByteHexLab', () => {
  it('keeps hexadecimal, decimal and binary switches in sync', async () => {
    const wrapper = mount(ByteHexLab)
    expect(wrapper.get('[data-testid="byte-hex-output"]').text()).toContain('AC')
    expect(wrapper.get('[data-testid="byte-decimal-output"]').text()).toContain('172')

    await wrapper.get('[data-testid="byte-hex-input"]').setValue('2a')
    expect(wrapper.get('[data-testid="byte-hex-output"]').text()).toContain('2A')
    expect(wrapper.get('[data-testid="byte-decimal-output"]').text()).toContain('42')

    await wrapper.get('[data-testid="byte-bit-0"]').trigger('click')
    expect(wrapper.get('[data-testid="byte-decimal-output"]').text()).toContain('170')
    expect(wrapper.get('[data-testid="byte-hex-output"]').text()).toContain('AA')
  })

  it('reports invalid values without changing the byte', async () => {
    const wrapper = mount(ByteHexLab)
    await wrapper.get('[data-testid="byte-hex-input"]').setValue('GG')
    expect(wrapper.text()).toContain('请输入 00 到 FF')
    expect(wrapper.get('[data-testid="byte-decimal-output"]').text()).toContain('172')

    await wrapper.get('[data-testid="byte-decimal-input"]').setValue('256')
    expect(wrapper.text()).toContain('0 到 255')
    expect(wrapper.get('[data-testid="byte-decimal-output"]').text()).toContain('172')
  })
})
