import { describe, expect, it } from 'vitest'
import {
  bitsToDecimal,
  clampDecimal,
  decimalToBits,
  incrementWithCarry,
  maximumForWidth,
  toggleBit,
} from './binary'

describe('binary number utilities', () => {
  it.each([
    [0, 4, [0, 0, 0, 0]],
    [1, 4, [0, 0, 0, 1]],
    [5, 4, [0, 1, 0, 1]],
    [10, 4, [1, 0, 1, 0]],
    [13, 4, [1, 1, 0, 1]],
    [15, 4, [1, 1, 1, 1]],
    [42, 8, [0, 0, 1, 0, 1, 0, 1, 0]],
    [170, 8, [1, 0, 1, 0, 1, 0, 1, 0]],
    [255, 8, [1, 1, 1, 1, 1, 1, 1, 1]],
  ])('converts decimal %i into %i bits and back', (decimal, width, expectedBits) => {
    const bits = decimalToBits(decimal, width as 4 | 8)
    expect(bits).toEqual(expectedBits)
    expect(bitsToDecimal(bits)).toBe(decimal)
  })

  it('clamps invalid values to the selected width', () => {
    expect(clampDecimal(-3, 4)).toBe(0)
    expect(clampDecimal(42, 4)).toBe(15)
    expect(clampDecimal(42.9, 8)).toBe(42)
    expect(maximumForWidth(8)).toBe(255)
  })

  it('toggles one bit without mutating the source', () => {
    const source = decimalToBits(5, 4)
    expect(toggleBit(source, 0)).toEqual([1, 1, 0, 1])
    expect(source).toEqual([0, 1, 0, 1])
  })

  it('returns the least-significant-to-most-significant carry order', () => {
    expect(incrementWithCarry([0, 1, 1, 1])).toEqual({
      bits: [1, 0, 0, 0],
      flippedIndices: [3, 2, 1, 0],
      overflow: false,
    })
  })

  it('reports overflow and wraps the bit field to zero', () => {
    expect(incrementWithCarry([1, 1, 1, 1])).toEqual({
      bits: [0, 0, 0, 0],
      flippedIndices: [3, 2, 1, 0],
      overflow: true,
    })
  })
})
