import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FeedbackMemoryLab from './FeedbackMemoryLab.vue'

describe('FeedbackMemoryLab', () => {
  it('比较普通灯与松手后仍保持的记忆灯', async () => {
    const wrapper = mount(FeedbackMemoryLab)

    const ordinary = wrapper.get('[data-testid="ordinary-button"]')
    await ordinary.trigger('pointerdown')
    expect(wrapper.text()).toContain('按钮现在按着，所以灯亮')
    await ordinary.trigger('pointerup')
    expect(wrapper.text()).toContain('按钮已经松开，所以灯灭')

    const memorySet = wrapper.get('[data-testid="memory-set-button"]')
    await memorySet.trigger('pointerdown')
    await memorySet.trigger('pointerup')
    expect(wrapper.text()).toContain('SET 已经松开（SET=0），但保存状态 Q 仍为 1')

    await wrapper.get('[data-testid="memory-clear"]').trigger('click')
    expect(wrapper.text()).toContain('现在 Q=0')
  })

  it('让 OR 反馈环保持状态并能通过切断反馈清除', async () => {
    const wrapper = mount(FeedbackMemoryLab)
    const set = wrapper.get('[data-testid="feedback-set"]')

    await set.trigger('pointerdown')
    await set.trigger('pointerup')
    expect(wrapper.get('[data-testid="feedback-equation"]').text()).toContain('Q新 = SET 0 或 Q旧 1 = 1')

    const reset = wrapper.get('[data-testid="feedback-break"]')
    await reset.trigger('pointerdown')
    expect(wrapper.get('[data-testid="feedback-equation"]').text()).toContain('= 0')
    await reset.trigger('pointerup')
    expect(wrapper.get('[data-testid="feedback-equation"]').text()).toContain('Q新 = SET 0 或 Q旧 0 = 0')
  })

  it('操作 RS 锁存器并展示禁止后的未知状态', async () => {
    const wrapper = mount(FeedbackMemoryLab)
    const set = wrapper.get('[data-testid="rs-set"]')

    await set.trigger('pointerdown')
    expect(wrapper.text()).toContain('置位 SET')
    await set.trigger('pointerup')
    expect(wrapper.text()).toContain('保持 HOLD')

    const invalid = wrapper.get('[data-testid="rs-invalid"]')
    await invalid.trigger('pointerdown')
    expect(wrapper.text()).toContain('禁止 INVALID')
    await invalid.trigger('pointerup')
    expect(wrapper.text()).toContain('结果未知 UNSETTLED')

    const reset = wrapper.get('[data-testid="rs-reset"]')
    await reset.trigger('pointerdown')
    expect(wrapper.text()).toContain('复位 RESET')
    await reset.trigger('pointerup')
    expect(wrapper.text()).toContain('保持 HOLD')
  })

  it('让 D 锁存器在 WRITE 打开时跟随、关闭时保持并记录操作', async () => {
    const wrapper = mount(FeedbackMemoryLab)

    await wrapper.get('[data-testid="d-data"]').trigger('click')
    expect(wrapper.get('[data-testid="d-q"]').text()).toBe('0')
    expect(wrapper.text()).toContain('WRITE 关闭：D 变成 1，Q 仍保持 0')

    await wrapper.get('[data-testid="d-write"]').trigger('click')
    expect(wrapper.get('[data-testid="d-q"]').text()).toBe('1')
    expect(wrapper.text()).toContain('写入窗口打开：当前 D=1 进入 Q')

    await wrapper.get('[data-testid="d-write"]').trigger('click')
    await wrapper.get('[data-testid="d-data"]').trigger('click')
    expect(wrapper.get('[data-testid="d-q"]').text()).toBe('1')

    await wrapper.get('[data-testid="d-clear"]').trigger('click')
    expect(wrapper.get('[data-testid="d-q"]').text()).toBe('0')
  })

  it('完成写入、保持和覆盖的三步任务', async () => {
    const wrapper = mount(FeedbackMemoryLab)

    await wrapper.get('[data-testid="challenge-data"]').trigger('click')
    await wrapper.get('[data-testid="challenge-write"]').trigger('click')
    expect(wrapper.get('[data-testid="challenge-status"]').text()).toContain('STEP 2 / 3')

    await wrapper.get('[data-testid="challenge-write"]').trigger('click')
    await wrapper.get('[data-testid="challenge-data"]').trigger('click')
    expect(wrapper.get('[data-testid="challenge-status"]').text()).toContain('STEP 3 / 3')

    await wrapper.get('[data-testid="challenge-write"]').trigger('click')
    expect(wrapper.get('[data-testid="challenge-status"]').text()).toContain('MEMORY TEST PASSED')
    expect(wrapper.get('[data-testid="challenge-status"]').text()).toContain('写入 → 保持 → 覆盖')
  })
})
