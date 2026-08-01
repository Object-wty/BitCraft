export type Bit = 0 | 1
export type BitWidth = 4 | 8

export interface IncrementResult {
  bits: Bit[]
  flippedIndices: number[]
  overflow: boolean
}

export function maximumForWidth(width: BitWidth): number {
  return 2 ** width - 1
}

export function clampDecimal(value: number, width: BitWidth): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(maximumForWidth(width), Math.max(0, Math.trunc(value)))
}

export function decimalToBits(value: number, width: BitWidth): Bit[] {
  const normalized = clampDecimal(value, width)
  return Array.from({ length: width }, (_, index) => {
    const weight = 2 ** (width - index - 1)
    return normalized & weight ? 1 : 0
  })
}

export function bitsToDecimal(bits: readonly Bit[]): number {
  return bits.reduce<number>(
    (total, bit, index) => total + bit * 2 ** (bits.length - index - 1),
    0,
  )
}

export function toggleBit(bits: readonly Bit[], index: number): Bit[] {
  if (index < 0 || index >= bits.length) return [...bits]
  return bits.map((bit, bitIndex) => (bitIndex === index ? (bit === 1 ? 0 : 1) : bit))
}

export function incrementWithCarry(bits: readonly Bit[]): IncrementResult {
  const nextBits = [...bits]
  const flippedIndices: number[] = []
  let carry = 1

  for (let index = nextBits.length - 1; index >= 0 && carry; index -= 1) {
    flippedIndices.push(index)
    if (nextBits[index] === 0) {
      nextBits[index] = 1
      carry = 0
    } else {
      nextBits[index] = 0
    }
  }

  return {
    bits: nextBits as Bit[],
    flippedIndices,
    overflow: carry === 1,
  }
}
