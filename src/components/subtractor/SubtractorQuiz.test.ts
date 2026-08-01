import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SubtractorQuiz from './SubtractorQuiz.vue'

describe('SubtractorQuiz', () => {
  it('错误不推进，正确后完成四道题并可重新开始', async () => {
    const wrapper = mount(SubtractorQuiz)

    await wrapper.get('[data-testid="sub-quiz-option-0"]').trigger('click')
    expect(wrapper.text()).toContain('再想一下')
    expect(wrapper.text()).toContain('CHECKPOINT 1 / 4')

    const correctAnswers = [1, 0, 2, 1]
    for (const answer of correctAnswers) {
      await wrapper.get(`[data-testid="sub-quiz-option-${answer}"]`).trigger('click')
      expect(wrapper.text()).toContain('回答正确')
      await wrapper.get('[data-testid="sub-quiz-next"]').trigger('click')
    }

    expect(wrapper.get('[data-testid="sub-quiz-complete"]').text()).toContain('一个全减器处理一列')
    await wrapper.get('[data-testid="sub-quiz-complete"] button').trigger('click')
    expect(wrapper.text()).toContain('CHECKPOINT 1 / 4')
  })
})

