import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SubtractorLessons from './SubtractorLessons.vue'

describe('SubtractorLessons', () => {
  it('用单位灯解释 0 减 1 的借位等式', () => {
    const wrapper = mount(SubtractorLessons)

    expect(wrapper.get('[data-testid="borrow-equation"]').text()).toContain('0 + 2 × 1 − 1 = 1')
    expect(wrapper.get('[data-testid="half-sub-difference"]').text()).toBe('1')
    expect(wrapper.get('[data-testid="half-sub-borrow"]').text()).toBe('1')
  })

  it('实时更新半减器和全减器的输出与说明', async () => {
    const wrapper = mount(SubtractorLessons)

    expect(wrapper.get('[data-testid="full-sub-equation"]').text()).toContain('0 + 2 × 1 − 0 − 1 = 1')
    expect(wrapper.get('[data-testid="full-sub-difference"]').text()).toBe('1')
    expect(wrapper.get('[data-testid="full-sub-borrow"]').text()).toBe('1')
    expect(wrapper.text()).toContain('只有 BI=1 也需要借位')

    await wrapper.get('[data-testid="full-sub-a"]').trigger('click')
    expect(wrapper.get('[data-testid="full-sub-equation"]').text()).toContain('1 + 2 × 0 − 0 − 1 = 0')
    expect(wrapper.get('[data-testid="full-sub-difference"]').text()).toBe('0')
    expect(wrapper.get('[data-testid="full-sub-borrow"]').text()).toBe('0')
  })
})

