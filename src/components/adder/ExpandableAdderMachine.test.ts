import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ExpandableAdderMachine from './ExpandableAdderMachine.vue'

describe('ExpandableAdderMachine', () => {
  it('默认用四个拨动开关组成两位加法器并显示十进制结果', async () => {
    const wrapper = mount(ExpandableAdderMachine)

    expect(wrapper.findAll('[data-testid^="expand-a-bit-"]')).toHaveLength(2)
    expect(wrapper.findAll('[data-testid^="expand-b-bit-"]')).toHaveLength(2)
    expect(wrapper.findAll('[data-testid^="expand-fa-"]')).toHaveLength(2)
    expect(wrapper.findAll('[data-testid^="bit-column-"]')).toHaveLength(2)
    expect(wrapper.get('[data-testid="bit-column-1"]').text()).toContain('A1 开关')
    expect(wrapper.get('[data-testid="bit-column-1"]').text()).toContain('B1 开关')
    expect(wrapper.get('[data-testid="bit-column-1"]').text()).toContain('FA1')
    expect(wrapper.get('[data-testid="bit-column-1"]').text()).toContain('S1 结果灯')
    expect(wrapper.text()).toContain('一条竖列就是一个全加器')
    expect(wrapper.get('[data-testid="expand-binary-result"]').text()).toContain('11')
    expect(wrapper.get('[data-testid="expand-binary-result"]').text()).toContain('110')
    expect(wrapper.get('[data-testid="expand-decimal-result"]').text()).toContain('3 + 3 = 6')

    await wrapper.get('[data-testid="expand-a-bit-0"]').trigger('click')
    expect(wrapper.get('[data-testid="expand-decimal-result"]').text()).toContain('1 + 3 = 4')
  })

  it('通过加号依次扩展到 3、4、8 个全加器并保留当前数值', async () => {
    const wrapper = mount(ExpandableAdderMachine)
    const plus = wrapper.get('[data-testid="expander-plus"]')

    await plus.trigger('click')
    expect(wrapper.findAll('[data-testid^="expand-fa-"]')).toHaveLength(3)
    expect(wrapper.get('[data-testid="expand-decimal-result"]').text()).toContain('3 + 3 = 6')

    await plus.trigger('click')
    expect(wrapper.findAll('[data-testid^="expand-fa-"]')).toHaveLength(4)

    await plus.trigger('click')
    expect(wrapper.findAll('[data-testid^="expand-fa-"]')).toHaveLength(8)
    expect(wrapper.findAll('[data-testid^="expand-a-bit-"]')).toHaveLength(8)
    expect(wrapper.findAll('[data-testid^="expand-b-bit-"]')).toHaveLength(8)
    expect(wrapper.text()).toContain('最大输入 255')
    expect(wrapper.text()).toContain('两数相加最大')
    expect(wrapper.text()).toContain('510')
    expect(plus.attributes('disabled')).toBeDefined()
  })
})
