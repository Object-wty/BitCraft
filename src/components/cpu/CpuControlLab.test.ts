import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AdiWalkthrough from './AdiWalkthrough.vue'
import CpuChallenge from './CpuChallenge.vue'
import CpuMachine from './CpuMachine.vue'
import FetchCycleLab from './FetchCycleLab.vue'
import InstructionDecoderLab from './InstructionDecoderLab.vue'

afterEach(() => vi.useRealTimers())

describe('FetchCycleLab', () => {
  it('walks from PC enable to the PC clock edge', async () => {
    const wrapper = mount(FetchCycleLab)
    for (let step = 0; step < 5; step += 1) {
      await wrapper.get('[data-testid="fetch-next"]').trigger('click')
    }
    expect(wrapper.get('[data-testid="fetch-ir"]').text()).toBe('C6')
    expect(wrapper.get('[data-testid="fetch-pc"]').text()).toBe('0001')
    expect(wrapper.text()).toContain('PC CLOCK')
  })
})

describe('InstructionDecoderLab', () => {
  it('changes instruction length and safely rejects unknown opcodes', async () => {
    const wrapper = mount(InstructionDecoderLab)
    expect(wrapper.get('[data-testid="decoded-mnemonic"]').text()).toBe('ADI d8')
    await wrapper.get('[data-testid="opcode-32"]').trigger('click')
    expect(wrapper.get('[data-testid="decoded-mnemonic"]').text()).toBe('STA addr16')
    expect(wrapper.text()).toContain('3 BYTES')
    await wrapper.get('[data-testid="opcode-FF"]').trigger('click')
    expect(wrapper.get('[data-testid="decoded-mnemonic"]').text()).toBe('UNKNOWN OPCODE')
    expect(wrapper.text()).toContain('安全停机')
  })
})

describe('AdiWalkthrough', () => {
  it('keeps all six micro-operations and writes 4C with carry', async () => {
    const wrapper = mount(AdiWalkthrough)
    for (let step = 0; step < 6; step += 1) {
      await wrapper.get('[data-testid="adi-next"]').trigger('click')
    }
    expect(wrapper.get('[data-testid="adi-acc"]').text()).toBe('4C')
    expect(wrapper.text()).toContain('CY 1')
    expect(wrapper.findAll('.adi-timeline button.done')).toHaveLength(6)
  })
})

describe('CpuMachine', () => {
  it('runs the complete program, writes 1D4C and halts', async () => {
    const wrapper = mount(CpuMachine)
    for (let step = 0; step < 60; step += 1) {
      const button = wrapper.get('[data-testid="cpu-step"]')
      if (button.attributes('disabled') !== undefined) break
      await button.trigger('click')
    }
    expect(wrapper.get('[data-testid="cpu-result-word"]').text()).toBe('1D4C')
    expect(wrapper.get('[data-testid="cpu-status"]').text()).toContain('HALTED')
    expect(wrapper.get('[data-testid="cpu-acc"]').text()).toBe('1D')

    await wrapper.get('[data-testid="cpu-reset"]').trigger('click')
    expect(wrapper.get('[data-testid="cpu-result-word"]').text()).toBe('1D4C')
    expect(wrapper.get('[data-testid="cpu-pc"]').text()).toBe('0000')
    await wrapper.get('[data-testid="cpu-replay"]').trigger('click')
    expect(wrapper.get('[data-testid="cpu-result-word"]').text()).toBe('0000')
  })

  it('pauses automatic running and clears its timer on unmount', async () => {
    vi.useFakeTimers()
    const wrapper = mount(CpuMachine)
    await wrapper.get('[data-testid="cpu-run"]').trigger('click')
    expect(wrapper.get('[data-testid="cpu-run"]').text()).toContain('暂停')
    await vi.advanceTimersByTimeAsync(1000)
    await wrapper.get('[data-testid="cpu-run"]').trigger('click')
    const clock = wrapper.get('[data-testid="cpu-pc"]').text()
    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.get('[data-testid="cpu-pc"]').text()).toBe(clock)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('CpuChallenge', () => {
  it('passes five concepts and the final machine verification', async () => {
    const wrapper = mount(CpuChallenge)
    for (const answer of [0, 1, 2, 0, 1]) {
      await wrapper.get(`[data-testid="cpu-challenge-choice-${answer}"]`).trigger('click')
      expect(wrapper.text()).toContain('PASS')
      await wrapper.get('[data-testid="cpu-challenge-next"]').trigger('click')
    }
    await wrapper.get('[data-testid="cpu-challenge-run"]').trigger('click')
    expect(wrapper.text()).toContain('CPU 在')
    await wrapper.get('[data-testid="cpu-challenge-next"]').trigger('click')
    expect(wrapper.text()).toContain('CPU CONTROL VERIFIED')
  })
})
