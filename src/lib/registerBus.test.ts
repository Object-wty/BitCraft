import { describe, expect, it } from 'vitest'
import {
  clockRegisterFromBus,
  createRegisterArray,
  decrement16,
  increment16,
  joinRegisterPair,
  resolveTriStateBus,
  splitRegisterPair,
} from './registerBus'

describe('register bus model', () => {
  it('distinguishes floating, valid and contended buses', () => {
    const floating = resolveTriStateBus([
      { source: 'A', value: 0xaa, enabled: false },
    ])
    expect(floating).toMatchObject({ status: 'floating', value: null })
    expect(floating.bits).toEqual(Array(8).fill('Z'))

    const valid = resolveTriStateBus([
      { source: 'A', value: 0xaa, enabled: true },
      { source: 'B', value: 0x0f, enabled: false },
    ])
    expect(valid).toMatchObject({ status: 'valid', value: 0xaa, activeSources: ['A'] })
    expect(valid.bits.join('')).toBe('10101010')

    const conflict = resolveTriStateBus([
      { source: 'A', value: 0xaa, enabled: true },
      { source: 'B', value: 0x0f, enabled: true },
    ])
    expect(conflict.status).toBe('contention')
    expect(conflict.value).toBeNull()
    expect(conflict.bits).toContain('X')
    expect(conflict.conflictBits.length).toBeGreaterThan(0)
  })

  it('treats two equal active drivers as multiple drivers', () => {
    const bus = resolveTriStateBus([
      { source: 'A', value: 0x55, enabled: true },
      { source: 'B', value: 0x55, enabled: true },
    ])
    expect(bus.status).toBe('contention')
    expect(bus.value).toBeNull()
    expect(bus.conflictBits).toEqual([])
  })

  it('writes only a valid bus on the clock edge', () => {
    const registers = createRegisterArray({ B: 0x2a, D: 0 })
    const valid = resolveTriStateBus([{ source: 'B', value: registers.B, enabled: true }])
    const copied = clockRegisterFromBus(registers, 'D', valid)
    expect(copied.written).toBe(true)
    expect(copied.registers.D).toBe(0x2a)
    expect(copied.registers.B).toBe(0x2a)

    const floating = resolveTriStateBus([])
    const rejected = clockRegisterFromBus(copied.registers, 'C', floating)
    expect(rejected.written).toBe(false)
    expect(rejected.registers.C).toBe(0)
    expect(rejected.error).toContain('阻止')
  })

  it('combines and splits H/L and wraps 16-bit stepping', () => {
    expect(joinRegisterPair(0x12, 0x34)).toBe(0x1234)
    expect(splitRegisterPair(0x1234)).toEqual({ high: 0x12, low: 0x34 })
    expect(increment16(0xffff)).toBe(0)
    expect(decrement16(0)).toBe(0xffff)
  })
})
