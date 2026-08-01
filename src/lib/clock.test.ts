import { describe, expect, it } from 'vitest'
import {
  captureRegister,
  createMasterSlaveState,
  detectClockEdge,
  updateEdgeTriggeredD,
  updateMasterSlaveDFF,
  updateMasterWhileLow,
} from './clock'

describe('clock and edge-triggered storage', () => {
  it('识别上升沿、下降沿和没有变化', () => {
    expect(detectClockEdge(0, 1)).toBe('rising')
    expect(detectClockEdge(1, 0)).toBe('falling')
    expect(detectClockEdge(0, 0)).toBe('none')
    expect(detectClockEdge(1, 1)).toBe('none')
  })

  it('仅在上升沿让 D 触发器采样输入', () => {
    expect(updateEdgeTriggeredD(0, 1, 0, 0)).toEqual({ q: 0, edge: 'none', captured: false })
    expect(updateEdgeTriggeredD(0, 1, 0, 1)).toEqual({ q: 1, edge: 'rising', captured: true })
    expect(updateEdgeTriggeredD(1, 0, 1, 1)).toEqual({ q: 1, edge: 'none', captured: false })
    expect(updateEdgeTriggeredD(1, 0, 1, 0)).toEqual({ q: 1, edge: 'falling', captured: false })
  })

  it('用主锁存器和从锁存器形成上升沿触发', () => {
    let state = createMasterSlaveState()
    state = updateMasterWhileLow(state, 1)
    expect(state).toEqual({ master: 1, q: 0, clock: 0 })
    state = updateMasterSlaveDFF(state, 1, 1)
    expect(state).toEqual({ master: 1, q: 1, clock: 1 })
    state = updateMasterWhileLow(state, 0)
    expect(state.q).toBe(1)
    state = updateMasterSlaveDFF(state, 0, 0)
    expect(state).toEqual({ master: 0, q: 1, clock: 0 })
  })

  it('让寄存器的所有位在同一个上升沿一起采样', () => {
    const previous = [0, 0, 0, 0] as const
    const data = [1, 0, 1, 0] as const
    expect(captureRegister(previous, data, 0, 0).bits).toEqual(previous)
    expect(captureRegister(previous, data, 0, 1)).toEqual({
      bits: [1, 0, 1, 0],
      edge: 'rising',
      captured: true,
    })
  })

  it('拒绝位数不一致或空寄存器', () => {
    expect(() => captureRegister([0], [0, 1], 0, 1)).toThrow(RangeError)
    expect(() => captureRegister([], [], 0, 1)).toThrow(RangeError)
  })
})

