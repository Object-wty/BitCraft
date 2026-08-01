import { describe, expect, it } from 'vitest'
import {
  createSRLatchState,
  deriveDInputs,
  feedbackStep,
  updateDLatch,
  updateSRLatch,
} from './memory'

describe('feedback and one-bit memory', () => {
  it('让反馈环在 SET 脉冲结束后保持 1，并在断开后清零', () => {
    let q = feedbackStep(0, 1, true)
    expect(q).toBe(1)
    q = feedbackStep(q, 0, true)
    expect(q).toBe(1)
    q = feedbackStep(q, 0, false)
    expect(q).toBe(0)
  })

  it('让 RS 锁存器置位、保持、复位并重复操作', () => {
    let state = createSRLatchState()
    state = updateSRLatch(state, 1, 0)
    expect(state).toEqual({ q: 1, qBar: 0, mode: 'set' })
    state = updateSRLatch(state, 0, 0)
    expect(state).toEqual({ q: 1, qBar: 0, mode: 'hold' })
    state = updateSRLatch(state, 0, 1)
    expect(state).toEqual({ q: 0, qBar: 1, mode: 'reset' })
    state = updateSRLatch(state, 0, 0)
    expect(state.mode).toBe('hold')
  })

  it('在 RS 禁止状态释放后显示未知，并由下一次有效操作恢复', () => {
    let state = updateSRLatch(createSRLatchState(1), 1, 1)
    expect(state).toEqual({ q: 0, qBar: 0, mode: 'invalid' })
    state = updateSRLatch(state, 0, 0)
    expect(state).toEqual({ q: null, qBar: null, mode: 'unsettled' })
    state = updateSRLatch(state, 0, 1)
    expect(state).toEqual({ q: 0, qBar: 1, mode: 'reset' })
  })

  it('让 D 锁存器在 WRITE 打开时跟随、关闭时保持', () => {
    let q = updateDLatch(0, 1, 0)
    expect(q).toBe(0)
    q = updateDLatch(q, 1, 1)
    expect(q).toBe(1)
    q = updateDLatch(q, 0, 0)
    expect(q).toBe(1)
    q = updateDLatch(q, 0, 1)
    expect(q).toBe(0)
  })

  it('保证 D 锁存器派生的 S、R 永远不会同时为 1', () => {
    expect(deriveDInputs(0, 0)).toEqual({ set: 0, reset: 0 })
    expect(deriveDInputs(1, 0)).toEqual({ set: 0, reset: 0 })
    expect(deriveDInputs(0, 1)).toEqual({ set: 0, reset: 1 })
    expect(deriveDInputs(1, 1)).toEqual({ set: 1, reset: 0 })
  })
})
