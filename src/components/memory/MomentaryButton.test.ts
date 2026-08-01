import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import MomentaryButton from './MomentaryButton.vue'

describe('MomentaryButton', () => {
  it('响应指针和键盘的按下与释放', async () => {
    const wrapper = mount(MomentaryButton, {
      props: { active: false, label: 'SET' },
    })

    await wrapper.trigger('pointerdown')
    expect(wrapper.emitted('press')).toHaveLength(1)
    await wrapper.trigger('pointerup')
    expect(wrapper.emitted('release')).toHaveLength(1)

    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(2)
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('release')).toHaveLength(2)
  })
})
