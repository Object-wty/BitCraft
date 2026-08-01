import { evaluateGate, type BinaryState } from './logicGates'

export type SubtractorWidth = 2 | 3 | 4 | 8

export interface HalfSubtractorResult {
  difference: BinaryState
  borrow: BinaryState
}

export interface FullSubtractorResult {
  difference: BinaryState
  borrowOut: BinaryState
  firstDifference: BinaryState
  firstBorrow: BinaryState
  secondBorrow: BinaryState
}

export interface FullSubtractorStage extends FullSubtractorResult {
  bitIndex: number
  inputA: BinaryState
  inputB: BinaryState
  borrowIn: BinaryState
}

export interface RippleSubtractorResult {
  differenceBits: BinaryState[]
  borrowOut: BinaryState
  stages: FullSubtractorStage[]
}

export function halfSubtract(
  inputA: BinaryState,
  inputB: BinaryState,
): HalfSubtractorResult {
  return {
    difference: evaluateGate('xor', inputA, inputB),
    borrow: evaluateGate(
      'and',
      evaluateGate('not', inputA),
      inputB,
    ),
  }
}

export function fullSubtract(
  inputA: BinaryState,
  inputB: BinaryState,
  borrowIn: BinaryState,
): FullSubtractorResult {
  const first = halfSubtract(inputA, inputB)
  const second = halfSubtract(first.difference, borrowIn)

  return {
    difference: second.difference,
    borrowOut: evaluateGate('or', first.borrow, second.borrow),
    firstDifference: first.difference,
    firstBorrow: first.borrow,
    secondBorrow: second.borrow,
  }
}

export function rippleSubtract(
  inputA: readonly BinaryState[],
  inputB: readonly BinaryState[],
  initialBorrow: BinaryState = 0,
): RippleSubtractorResult {
  if (
    inputA.length !== inputB.length
    || ![2, 3, 4, 8].includes(inputA.length)
  ) {
    throw new RangeError('行波减法器只接受长度相同的 2、3、4 或 8 位输入。')
  }

  const differenceBits = Array<BinaryState>(inputA.length).fill(0)
  const stages: FullSubtractorStage[] = []
  let borrowIn = initialBorrow

  for (let arrayIndex = inputA.length - 1; arrayIndex >= 0; arrayIndex -= 1) {
    const bitIndex = inputA.length - arrayIndex - 1
    const inputBitA = inputA[arrayIndex]!
    const inputBitB = inputB[arrayIndex]!
    const result = fullSubtract(inputBitA, inputBitB, borrowIn)

    differenceBits[arrayIndex] = result.difference
    stages.push({
      bitIndex,
      inputA: inputBitA,
      inputB: inputBitB,
      borrowIn,
      ...result,
    })
    borrowIn = result.borrowOut
  }

  return { differenceBits, borrowOut: borrowIn, stages }
}

export function maximumForSubtractorWidth(width: SubtractorWidth): number {
  return 2 ** width - 1
}

export function clampSubtractorValue(
  value: number,
  width: SubtractorWidth,
): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(
    maximumForSubtractorWidth(width),
    Math.max(0, Math.trunc(value)),
  )
}

export function numberToSubtractorBits(
  value: number,
  width: SubtractorWidth,
): BinaryState[] {
  const normalized = clampSubtractorValue(value, width)
  return Array.from({ length: width }, (_, index) => {
    const weight = 2 ** (width - index - 1)
    return normalized & weight ? 1 : 0
  })
}

export function subtractorBitsToNumber(
  bits: readonly BinaryState[],
): number {
  return bits.reduce<number>(
    (total, bit, index) => total + bit * 2 ** (bits.length - index - 1),
    0,
  )
}

