import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AluChallenge from './AluChallenge.vue'

describe('AluChallenge', () => {
  it('does not save an incorrect task configuration', async () => {
    const wrapper = mount(AluChallenge)
    await wrapper.get('[data-testid="alu-challenge-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="challenge-saved-acc"]').text()).toContain('00')
    expect(wrapper.get('[data-testid="alu-challenge-status"]').text()).toContain('TASK 1 / 5')
  })

  it('completes overflow, mask, invert, borrow and compare tasks', async () => {
    const wrapper = mount(AluChallenge)
    const configure = async (operation: string, a: string, b: string) => {
      await wrapper.get(`[data-testid="challenge-op-${operation}"]`).trigger('click')
      await wrapper.get(`[data-testid="challenge-a-${a}"]`).trigger('click')
      await wrapper.get(`[data-testid="challenge-b-${b}"]`).trigger('click')
      await wrapper.get('[data-testid="alu-challenge-clock"]').trigger('click')
    }
    await configure('add','C8','64')
    await configure('and','AA','0F')
    await configure('xor','55','FF')
    await configure('sub','00','01')
    await configure('compare','2A','2A')
    expect(wrapper.get('[data-testid="challenge-saved-acc"]').text()).toContain('FF')
    expect(wrapper.get('[data-testid="alu-challenge-status"]').text()).toContain('ALU TEST PASSED')
  })
})
