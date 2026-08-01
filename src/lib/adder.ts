import { evaluateGate, type BinaryState } from './logicGates'

export type AdderWidth = 2 | 3 | 4 | 8

export interface HalfAdderResult {
  sum: BinaryState
  carry: BinaryState
}

export interface FullAdderResult {
  sum: BinaryState
  carryOut: BinaryState
  firstSum: BinaryState
  firstCarry: BinaryState
  secondCarry: BinaryState
}

export interface FullAdderStage extends FullAdderResult {
  bitIndex: number
  inputA: BinaryState
  inputB: BinaryState
  carryIn: BinaryState
}

export interface RippleAdderResult {
  sumBits: BinaryState[]
  carryOut: BinaryState
  stages: FullAdderStage[]
}

export function halfAdd(inputA: BinaryState, inputB: BinaryState): HalfAdderResult {
  return {
    sum: evaluateGate('xor', inputA, inputB),
    carry: evaluateGate('and', inputA, inputB),
  }
}

export function fullAdd(
  inputA: BinaryState,
  inputB: BinaryState,
  carryIn: BinaryState,
): FullAdderResult {
  const first = halfAdd(inputA, inputB)
  const second = halfAdd(first.sum, carryIn)

  return {
    sum: second.sum,
    carryOut: evaluateGate('or', first.carry, second.carry),
    firstSum: first.sum,
    firstCarry: first.carry,
    secondCarry: second.carry,
  }
}

export function rippleAdd(
  inputA: readonly BinaryState[],
  inputB: readonly BinaryState[],
  initialCarry: BinaryState = 0,
): RippleAdderResult {
  if (inputA.length !== inputB.length || ![2, 3, 4, 8].includes(inputA.length)) {
    throw new RangeError('行波加法器只接受长度相同的 2、3、4 或 8 位输入。')
  }

  const sumBits = Array<BinaryState>(inputA.length).fill(0)
  const stages: FullAdderStage[] = []
  let carryIn = initialCarry

  for (let arrayIndex = inputA.length - 1; arrayIndex >= 0; arrayIndex -= 1) {
    const bitIndex = inputA.length - arrayIndex - 1
    const inputBitA = inputA[arrayIndex]!
    const inputBitB = inputB[arrayIndex]!
    const result = fullAdd(inputBitA, inputBitB, carryIn)

    sumBits[arrayIndex] = result.sum
    stages.push({
      bitIndex,
      inputA: inputBitA,
      inputB: inputBitB,
      carryIn,
      ...result,
    })
    carryIn = result.carryOut
  }

  return { sumBits, carryOut: carryIn, stages }
}

export function maximumForAdderWidth(width: AdderWidth): number {
  return 2 ** width - 1
}

export function clampAdderValue(value: number, width: AdderWidth): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(maximumForAdderWidth(width), Math.max(0, Math.trunc(value)))
}

export function numberToAdderBits(value: number, width: AdderWidth): BinaryState[] {
  const normalized = clampAdderValue(value, width)
  return Array.from({ length: width }, (_, index) => {
    const weight = 2 ** (width - index - 1)
    return normalized & weight ? 1 : 0
  })
}

export function adderBitsToNumber(bits: readonly BinaryState[]): number {
  return bits.reduce<number>(
    (total, bit, index) => total + bit * 2 ** (bits.length - index - 1),
    0,
  )
}

export function toggleAdderBit(
  bits: readonly BinaryState[],
  index: number,
): BinaryState[] {
  if (index < 0 || index >= bits.length) return [...bits]
  return bits.map((bit, bitIndex) =>
    bitIndex === index ? (bit === 1 ? 0 : 1) : bit,
  )
}
