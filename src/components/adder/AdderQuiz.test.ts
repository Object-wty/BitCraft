import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AdderQuiz from './AdderQuiz.vue'

describe('AdderQuiz', () => {
  it('错误不推进，正确后完成四道题并可重新开始', async () => {
    const wrapper = mount(AdderQuiz)

    await wrapper.get('[data-testid="quiz-option-1"]').trigger('click')
    expect(wrapper.text()).toContain('再想一下')
    expect(wrapper.text()).toContain('CHECKPOINT 1 / 4')

    const correctAnswers = [0, 1, 1, 2]
    for (const answer of correctAnswers) {
      await wrapper.get(`[data-testid="quiz-option-${answer}"]`).trigger('click')
      expect(wrapper.text()).toContain('回答正确')
      await wrapper.get('[data-testid="quiz-next"]').trigger('click')
    }

    expect(wrapper.get('[data-testid="quiz-complete"]').text()).toContain('一个全加器计算一列')
    await wrapper.get('[data-testid="quiz-complete"] button').trigger('click')
    expect(wrapper.text()).toContain('CHECKPOINT 1 / 4')
  })
})
