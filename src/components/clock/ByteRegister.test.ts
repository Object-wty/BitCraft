import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ByteRegister from './ByteRegister.vue'

describe('ByteRegister', () => {
  it('输入改变时保持旧值，并在 CLOCK 上升沿同时写入八位', async () => {
    const wrapper = mount(ByteRegister)

    expect(wrapper.get('[data-testid="register-output"]').text()).toContain('00000000')
    expect(wrapper.text()).toContain('输入已经改变，但还没有上升沿')

    await wrapper.get('[data-testid="register-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="register-output"]').text()).toContain('00101010')
    expect(wrapper.text()).toContain('STORED 42')

    await wrapper.get('[data-testid="register-input-0"]').trigger('click')
    expect(wrapper.get('[data-testid="register-output"]').text()).toContain('00101010')
    expect(wrapper.text()).toContain('输入已经改变，但还没有上升沿')

    await wrapper.get('[data-testid="register-clear"]').trigger('click')
    expect(wrapper.get('[data-testid="register-output"]').text()).toContain('00000000')
  })
})
