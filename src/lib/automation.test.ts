import { describe, expect, it } from 'vitest'
import {
  createAccumulatorMachine,
  resetAccumulatorMachine,
  stepAccumulatorMachine,
} from './automation'

function program(...values: number[]): number[] {
  return [...values, ...Array(16 - values.length).fill(0)]
}

function runUntilHalted(initial: ReturnType<typeof createAccumulatorMachine>) {
  let state = initial
  const events: string[] = []
  for (let index = 0; index < 40 && state.phase !== 'halted'; index += 1) {
    const result = stepAccumulatorMachine(state)
    events.push(result.event)
    state = result.state
  }
  return { state, events }
}

describe('automatic accumulating machine', () => {
  it('alternates accumulation and address advance, then stores at the sentinel', () => {
    const result = runUntilHalted(createAccumulatorMachine(program(3, 5, 7, 0)))
    expect(result.events).toEqual([
      'accumulate', 'advance', 'accumulate', 'advance', 'accumulate', 'advance', 'store-halt',
    ])
    expect(result.state.clockCount).toBe(7)
    expect(result.state.accumulator).toBe(15)
    expect(result.state.address).toBe(3)
    expect(result.state.memory[3]).toBe(15)
    expect(result.state.haltReason).toBe('complete')
  })

  it('does not change the address while accumulating or ACC while advancing', () => {
    const initial = createAccumulatorMachine(program(3, 0))
    const accumulated = stepAccumulatorMachine(initial).state
    expect(accumulated.address).toBe(0)
    expect(accumulated.accumulator).toBe(3)
    const advanced = stepAccumulatorMachine(accumulated).state
    expect(advanced.address).toBe(1)
    expect(advanced.accumulator).toBe(3)
  })

  it('treats zero as store-and-halt rather than an operand', () => {
    const result = stepAccumulatorMachine(createAccumulatorMachine(program(0)))
    expect(result.event).toBe('store-halt')
    expect(result.state.phase).toBe('halted')
    expect(result.state.clockCount).toBe(1)
  })

  it('keeps the low byte and lights carry on overflow', () => {
    const result = runUntilHalted(createAccumulatorMachine(program(200, 100, 0)))
    expect(result.state.accumulator).toBe(44)
    expect(result.state.memory[2]).toBe(44)
    expect(result.state.carry).toBe(1)
  })

  it('halts safely when all sixteen addresses lack a sentinel', () => {
    const result = runUntilHalted(createAccumulatorMachine(Array(16).fill(1)))
    expect(result.state.phase).toBe('halted')
    expect(result.state.haltReason).toBe('missing-sentinel')
    expect(result.events.at(-1)).toBe('fault')
  })

  it('resets control state without changing memory', () => {
    const state = createAccumulatorMachine(program(3, 0))
    const changed = stepAccumulatorMachine(state).state
    const reset = resetAccumulatorMachine(changed.memory)
    expect(reset.address).toBe(0)
    expect(reset.accumulator).toBe(0)
    expect(reset.clockCount).toBe(0)
    expect(reset.memory).toEqual(changed.memory)
  })

  it('validates program length and byte values', () => {
    expect(() => createAccumulatorMachine([0])).toThrow(RangeError)
    expect(() => createAccumulatorMachine([...Array(15).fill(0), 256])).toThrow(RangeError)
  })
})
