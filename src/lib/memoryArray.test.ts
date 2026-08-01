import { describe, expect, it } from 'vitest'
import {
  createMemory,
  decodeAddress,
  formatHexByte,
  parseHexByte,
  readMemory,
  writeMemory,
} from './memoryArray'

describe('byte and hexadecimal helpers', () => {
  it.each([
    [0, '00'],
    [15, '0F'],
    [42, '2A'],
    [85, '55'],
    [170, 'AA'],
    [255, 'FF'],
  ])('formats %i as %s', (value, hex) => {
    expect(formatHexByte(value)).toBe(hex)
    expect(parseHexByte(hex)).toEqual({ value, error: null })
  })

  it('accepts a prefix and rejects invalid bytes', () => {
    expect(parseHexByte(' 0xac ')).toEqual({ value: 172, error: null })
    expect(parseHexByte('GG').value).toBeNull()
    expect(parseHexByte('100').value).toBeNull()
    expect(parseHexByte('-1').value).toBeNull()
    expect(() => formatHexByte(256)).toThrow(RangeError)
  })
})

describe('memory array model', () => {
  it('creates, reads and immutably writes bytes', () => {
    const memory = createMemory(4)
    const written = writeMemory(memory, 2, 0xac)
    expect(memory).toEqual([0, 0, 0, 0])
    expect(written).toEqual([0, 0, 0xac, 0])
    expect(readMemory(written, 2)).toBe(0xac)
  })

  it('rejects invalid addresses, values and sizes', () => {
    const memory = createMemory(4)
    expect(() => readMemory(memory, 4)).toThrow(RangeError)
    expect(() => writeMemory(memory, -1, 1)).toThrow(RangeError)
    expect(() => writeMemory(memory, 0, 256)).toThrow(RangeError)
    expect(() => createMemory(0)).toThrow(RangeError)
  })

  it.each([0, 3, 15])('decodes address %i into one active line', (address) => {
    const lines = decodeAddress(address, 4)
    expect(lines).toHaveLength(16)
    expect(lines.filter((line) => line === 1)).toHaveLength(1)
    expect(lines[address]).toBe(1)
  })

  it('validates decoder width and address range', () => {
    expect(() => decodeAddress(0, 0)).toThrow(RangeError)
    expect(() => decodeAddress(4, 2)).toThrow(RangeError)
  })
})
