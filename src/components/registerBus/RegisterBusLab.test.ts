import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import HlAddressLab from './HlAddressLab.vue'
import RegisterArrayLab from './RegisterArrayLab.vue'
import RegisterBusChallenge from './RegisterBusChallenge.vue'
import TriStateBusLab from './TriStateBusLab.vue'

describe('TriStateBusLab', () => {
  it('shows floating, valid and contention states', async () => {
    const wrapper = mount(TriStateBusLab)
    expect(wrapper.get('[data-testid="tri-state-status"]').text()).toContain('FLOATING')
    expect(wrapper.text()).toContain('ZZZZ ZZZZ')

    await wrapper.get('[data-testid="source-a-enable"]').trigger('click')
    expect(wrapper.get('[data-testid="tri-state-status"]').text()).toContain('VALID')
    expect(wrapper.get('[data-testid="tri-state-status"]').text()).toContain('WRITE ALLOWED')

    await wrapper.get('[data-testid="source-b-enable"]').trigger('click')
    expect(wrapper.get('[data-testid="tri-state-status"]').text()).toContain('CONTENTION')
    expect(wrapper.get('[data-testid="tri-state-status"]').text()).toContain('WRITE BLOCKED')
    expect(wrapper.findAll('.rail-bits .conflict').length).toBeGreaterThan(0)
  })
})

describe('RegisterArrayLab', () => {
  it('copies B to D only after the clock edge and keeps B unchanged', async () => {
    const wrapper = mount(RegisterArrayLab)
    expect(wrapper.get('[data-testid="register-card-D"]').text()).toContain('0x00')

    await wrapper.get('[data-testid="prepare-b-to-d"]').trigger('click')
    expect(wrapper.get('[data-testid="register-card-D"]').text()).toContain('0x00')
    await wrapper.get('[data-testid="register-clock"]').trigger('click')

    expect(wrapper.get('[data-testid="register-card-D"]').text()).toContain('0x2A')
    expect(wrapper.get('[data-testid="register-card-B"]').text()).toContain('0x2A')
    expect(wrapper.get('[data-testid="register-status"]').text()).toContain('上升沿')
  })

  it('keeps the ALU accumulator tap visible when the shared bus is disabled', async () => {
    const wrapper = mount(RegisterArrayLab)
    await wrapper.get('[data-testid="register-source-A"]').trigger('click')
    await wrapper.get('[data-testid="register-output-enable"]').trigger('click')
    expect(wrapper.get('[data-testid="register-clock"]').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('始终可以读到累加器')
    expect(wrapper.text()).toContain('0x05')
  })
})

describe('HlAddressLab', () => {
  it('joins H/L and expands increment/decrement shortcuts', async () => {
    const wrapper = mount(HlAddressLab)
    expect(wrapper.get('[data-testid="hl-value"]').text()).toBe('1234')
    await wrapper.get('[data-testid="quick-increment"]').trigger('click')
    expect(wrapper.get('[data-testid="hl-value"]').text()).toBe('1235')
    expect(wrapper.get('[data-testid="hl-status"]').text()).toContain('四个控制信号')
    await wrapper.get('[data-testid="quick-decrement"]').trigger('click')
    expect(wrapper.get('[data-testid="hl-value"]').text()).toBe('1234')
  })

  it('loads address input only on the HL clock edge', async () => {
    const wrapper = mount(HlAddressLab)
    const input = wrapper.get('input[aria-label="十六进制地址输入"]')
    await input.setValue('ABCD')
    await input.trigger('change')
    await wrapper.get('[data-testid="address-input-enable"]').trigger('click')
    expect(wrapper.get('[data-testid="hl-value"]').text()).toBe('1234')
    await wrapper.get('[data-testid="hl-clock"]').trigger('click')
    expect(wrapper.get('[data-testid="hl-value"]').text()).toBe('ABCD')
  })
})

describe('RegisterBusChallenge', () => {
  it('completes all six fixed checkpoints', async () => {
    const wrapper = mount(RegisterBusChallenge)
    for (const answer of [1, 1, 0, 1, 1, 2]) {
      await wrapper.get(`[data-testid="bus-challenge-choice-${answer}"]`).trigger('click')
      expect(wrapper.text()).toContain('PASS')
      await wrapper.get('[data-testid="bus-challenge-next"]').trigger('click')
    }
    expect(wrapper.text()).toContain('SYSTEM CHECK PASSED')
    expect(wrapper.text()).toContain('1 SOURCE')
  })
})
