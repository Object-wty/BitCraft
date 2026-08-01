import { describe, expect, it } from 'vitest'
import {
  fullSubtract,
  halfSubtract,
  numberToSubtractorBits,
  rippleSubtract,
  subtractorBitsToNumber,
  type SubtractorWidth,
} from './subtractor'

describe('binary subtractors', () => {
  it('计算半减器的四种输入', () => {
    expect(halfSubtract(0, 0)).toEqual({ difference: 0, borrow: 0 })
    expect(halfSubtract(0, 1)).toEqual({ difference: 1, borrow: 1 })
    expect(halfSubtract(1, 0)).toEqual({ difference: 1, borrow: 0 })
    expect(halfSubtract(1, 1)).toEqual({ difference: 0, borrow: 0 })
  })

  it('计算全减器的八种输入并保留中间信号', () => {
    const bits = [0, 1] as const
    for (const inputA of bits) {
      for (const inputB of bits) {
        for (const borrowIn of bits) {
          const result = fullSubtract(inputA, inputB, borrowIn)
          expect(
            inputA + 2 * result.borrowOut - inputB - borrowIn,
          ).toBe(result.difference)
        }
      }
    }

    expect(fullSubtract(0, 0, 1)).toEqual({
      difference: 1,
      borrowOut: 1,
      firstDifference: 0,
      firstBorrow: 0,
      secondBorrow: 1,
    })
  })

  it.each([
    [2, 1, 2, 1, 0],
    [8, 1, 4, 7, 0],
    [255, 1, 8, 254, 0],
    [0, 1, 4, 15, 1],
  ])(
    '使用行波减法器计算 %i - %i（%i 位）',
    (inputA, inputB, width, rawExpected, borrowExpected) => {
      const result = rippleSubtract(
        numberToSubtractorBits(inputA, width as SubtractorWidth),
        numberToSubtractorBits(inputB, width as SubtractorWidth),
      )
      expect(subtractorBitsToNumber(result.differenceBits)).toBe(rawExpected)
      expect(result.borrowOut).toBe(borrowExpected)
      expect(result.stages).toHaveLength(width)
    },
  )

  it('让借位从最低位依次传播到更高位', () => {
    const result = rippleSubtract(
      numberToSubtractorBits(8, 4),
      numberToSubtractorBits(1, 4),
    )

    expect(result.differenceBits).toEqual([0, 1, 1, 1])
    expect(result.stages.map((stage) => stage.bitIndex)).toEqual([0, 1, 2, 3])
    expect(result.stages.map((stage) => stage.borrowIn)).toEqual([0, 1, 1, 1])
    expect(result.stages.map((stage) => stage.borrowOut)).toEqual([1, 1, 1, 0])
  })

  it('用最终借位解释无符号欠位的真实结果', () => {
    const width: SubtractorWidth = 4
    const result = rippleSubtract(
      numberToSubtractorBits(0, width),
      numberToSubtractorBits(1, width),
    )
    const rawValue = subtractorBitsToNumber(result.differenceBits)
    const mathematicalValue = rawValue - result.borrowOut * 2 ** width

    expect(result.differenceBits).toEqual([1, 1, 1, 1])
    expect(result.borrowOut).toBe(1)
    expect(mathematicalValue).toBe(-1)
  })

  it('拒绝不支持的位宽或长度不同的输入', () => {
    expect(() => rippleSubtract([0], [0])).toThrow(RangeError)
    expect(() => rippleSubtract([0, 0, 0, 0, 0], [0, 0, 0, 0, 0])).toThrow(RangeError)
    expect(() => rippleSubtract(
      numberToSubtractorBits(0, 2),
      numberToSubtractorBits(0, 8),
    )).toThrow(RangeError)
  })
})
