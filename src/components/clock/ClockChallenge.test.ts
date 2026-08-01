import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ClockChallenge from './ClockChallenge.vue'

describe('ClockChallenge', () => {
  it('完成写入、输入变化保持和再次覆盖', async () => {
    const wrapper = mount(ClockChallenge)
    await wrapper.get('[data-testid="clock-challenge-bit-0"]').trigger('click')
    await wrapper.get('[data-testid="clock-challenge-bit-2"]').trigger('click')
    await wrapper.get('[data-testid="clock-challenge-pulse"]').trigger('click')
    expect(wrapper.get('[data-testid="clock-challenge-status"]').text()).toContain('STEP 2 / 3')

    for (const index of [0,1,2,3]) await wrapper.get(`[data-testid="clock-challenge-bit-${index}"]`).trigger('click')
    expect(wrapper.get('[data-testid="clock-challenge-status"]').text()).toContain('STEP 3 / 3')

    await wrapper.get('[data-testid="clock-challenge-pulse"]').trigger('click')
    expect(wrapper.get('[data-testid="clock-challenge-status"]').text()).toContain('EDGE TEST PASSED')
  })
})
