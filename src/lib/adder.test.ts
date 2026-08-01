import { describe, expect, it } from 'vitest'
import {
  adderBitsToNumber,
  fullAdd,
  halfAdd,
  numberToAdderBits,
  rippleAdd,
} from './adder'

describe('binary adders', () => {
  it('计算半加器的四种输入', () => {
    expect(halfAdd(0, 0)).toEqual({ sum: 0, carry: 0 })
    expect(halfAdd(0, 1)).toEqual({ sum: 1, carry: 0 })
    expect(halfAdd(1, 0)).toEqual({ sum: 1, carry: 0 })
    expect(halfAdd(1, 1)).toEqual({ sum: 0, carry: 1 })
  })

  it('计算全加器的八种输入并保留中间信号', () => {
    const bits = [0, 1] as const
    for (const inputA of bits) {
      for (const inputB of bits) {
        for (const carryIn of bits) {
          const result = fullAdd(inputA, inputB, carryIn)
          expect(result.carryOut * 2 + result.sum).toBe(inputA + inputB + carryIn)
        }
      }
    }

    expect(fullAdd(1, 1, 1)).toEqual({
      sum: 1,
      carryOut: 1,
      firstSum: 0,
      firstCarry: 1,
      secondCarry: 0,
    })
  })

  it.each([
    [3, 3, 2, 6],
    [7, 1, 3, 8],
    [15, 15, 4, 30],
  ])('使用可扩展行波加法器计算 %i + %i（%i 位）', (inputA, inputB, width, expected) => {
    const result = rippleAdd(
      numberToAdderBits(inputA, width as 2 | 3 | 4),
      numberToAdderBits(inputB, width as 2 | 3 | 4),
    )
    expect(result.carryOut * 2 ** width + adderBitsToNumber(result.sumBits)).toBe(expected)
    expect(result.stages).toHaveLength(width)
  })

  it.each([
    [0, 0, 0],
    [5, 3, 8],
    [15, 1, 16],
    [85, 170, 255],
    [255, 1, 256],
    [255, 255, 510],
  ])('使用 8 位行波加法器计算 %i + %i', (inputA, inputB, expected) => {
    const result = rippleAdd(numberToAdderBits(inputA, 8), numberToAdderBits(inputB, 8))
    expect(result.carryOut * 256 + adderBitsToNumber(result.sumBits)).toBe(expected)
    expect(result.stages.map((stage) => stage.bitIndex)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  it('拒绝不支持的位宽或长度不同的输入', () => {
    expect(() => rippleAdd([0], [0])).toThrow(RangeError)
    expect(() => rippleAdd([0, 0, 0, 0, 0], [0, 0, 0, 0, 0])).toThrow(RangeError)
    expect(() => rippleAdd(numberToAdderBits(0, 2), numberToAdderBits(0, 8))).toThrow(RangeError)
  })
})
