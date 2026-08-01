import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ExpandableSubtractorMachine from './ExpandableSubtractorMachine.vue'

describe('ExpandableSubtractorMachine', () => {
  it('默认用四个开关组成两位减法器并展示一次成功借位', async () => {
    const wrapper = mount(ExpandableSubtractorMachine)

    expect(wrapper.findAll('[data-testid^="subtractor-a-bit-"]')).toHaveLength(2)
    expect(wrapper.findAll('[data-testid^="subtractor-b-bit-"]')).toHaveLength(2)
    expect(wrapper.findAll('[data-testid^="expand-fs-"]')).toHaveLength(2)
    expect(wrapper.get('[data-testid="subtractor-bit-column-0"]').text()).toContain('FS0')
    expect(wrapper.get('[data-testid="subtractor-bit-column-0"]').text()).toContain('BI=0')
    expect(wrapper.get('[data-testid="subtractor-bit-column-1"]').text()).toContain('BI=1')
    expect(wrapper.get('[data-testid="subtractor-binary-result"]').text()).toContain('10')
    expect(wrapper.get('[data-testid="subtractor-binary-result"]').text()).toContain('01')
    expect(wrapper.get('[data-testid="subtractor-decimal-result"]').text()).toContain('2 − 1 = 1')
    expect(wrapper.get('[data-testid="underflow-status"]').text()).toContain('借位已经在机器内部还清')

    await wrapper.get('[data-testid="subtractor-a-bit-0"]').trigger('click')
    expect(wrapper.get('[data-testid="subtractor-decimal-result"]').text()).toContain('0 − 1 = -1')
    expect(wrapper.get('[data-testid="underflow-status"]').text()).toContain('无符号机器发生欠位')
  })

  it('通过加号依次扩展到 3、4、8 个全减器并保留当前数值', async () => {
    const wrapper = mount(ExpandableSubtractorMachine)
    const plus = wrapper.get('[data-testid="subtractor-expander-plus"]')

    await plus.trigger('click')
    expect(wrapper.findAll('[data-testid^="expand-fs-"]')).toHaveLength(3)
    expect(wrapper.get('[data-testid="subtractor-decimal-result"]').text()).toContain('2 − 1 = 1')

    await plus.trigger('click')
    expect(wrapper.findAll('[data-testid^="expand-fs-"]')).toHaveLength(4)

    await plus.trigger('click')
    expect(wrapper.findAll('[data-testid^="expand-fs-"]')).toHaveLength(8)
    expect(wrapper.findAll('[data-testid^="subtractor-a-bit-"]')).toHaveLength(8)
    expect(wrapper.findAll('[data-testid^="subtractor-b-bit-"]')).toHaveLength(8)
    expect(wrapper.text()).toContain('最大输入 255')
    expect(plus.attributes('disabled')).toBeDefined()
  })

  it('提供连续借位和最终欠位示例', async () => {
    const wrapper = mount(ExpandableSubtractorMachine)

    await wrapper.get('[data-testid="preset-underflow"]').trigger('click')
    expect(wrapper.get('[data-testid="subtractor-decimal-result"]').text()).toContain('1 − 2 = -1')
    expect(wrapper.get('[data-testid="final-borrow-lamp"]').text()).toContain('1')
    expect(wrapper.get('[data-testid="underflow-status"]').text()).toContain('3 − 4 = -1')

    await wrapper.get('[data-testid="preset-borrow-chain"]').trigger('click')
    expect(wrapper.get('[data-testid="subtractor-decimal-result"]').text()).toContain('2 − 1 = 1')
    expect(wrapper.get('[data-testid="final-borrow-lamp"]').text()).toContain('0')
  })
})

