import {
  adderBitsToNumber,
  numberToAdderBits,
  rippleAdd,
} from './adder'
import { evaluateGate, type BinaryState } from './logicGates'

export type AluOperation = 'add' | 'adc' | 'sub' | 'sbb' | 'and' | 'xor' | 'or' | 'compare'

export interface AluOperationMeta {
  code: number
  codeBits: string
  operation: AluOperation
  shortName: string
  name: string
  expression: string
  description: string
}

export interface AluFlags {
  carry: BinaryState
  zero: BinaryState
  sign: BinaryState
}

export interface AluEvaluation {
  operation: AluOperation
  code: number
  inputA: number
  inputB: number
  carryIn: BinaryState
  result: number
  rawResult: number
  transformedB: number
  adderCarryIn: BinaryState
  flags: AluFlags
  writeResult: boolean
}

export const ALU_OPERATIONS: readonly AluOperationMeta[] = Object.freeze([
  { code: 0b000, codeBits: '000', operation: 'add', shortName: 'ADD', name: '加法', expression: 'A + B', description: '相加并输出进位。' },
  { code: 0b001, codeBits: '001', operation: 'adc', shortName: 'ADC', name: '带进位加法', expression: 'A + B + CY', description: '把上一字节的进位也加进来。' },
  { code: 0b010, codeBits: '010', operation: 'sub', shortName: 'SUB', name: '减法', expression: 'A − B', description: '对 B 取反并加 1。' },
  { code: 0b011, codeBits: '011', operation: 'sbb', shortName: 'SBB', name: '带借位减法', expression: 'A − B − BORROW', description: '继续处理上一字节的借位。' },
  { code: 0b100, codeBits: '100', operation: 'and', shortName: 'AND', name: '按位与', expression: 'A AND B', description: '每一列都为 1 才输出 1。' },
  { code: 0b101, codeBits: '101', operation: 'xor', shortName: 'XOR', name: '按位异或', expression: 'A XOR B', description: '每一列不相同才输出 1。' },
  { code: 0b110, codeBits: '110', operation: 'or', shortName: 'OR', name: '按位或', expression: 'A OR B', description: '每一列至少一个 1 就输出 1。' },
  { code: 0b111, codeBits: '111', operation: 'compare', shortName: 'CMP', name: '比较', expression: 'A − B / FLAGS ONLY', description: '像减法一样更新标志，但不覆盖 ACC。' },
])

function assertByte(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 0 || value > 0xff) {
    throw new RangeError(`${name} 必须是 0 到 255 之间的整数。`)
  }
}

export function decodeAluOperation(code: number): AluOperation {
  if (!Number.isInteger(code) || code < 0 || code > 7) {
    throw new RangeError('ALU 功能码必须是 0 到 7 之间的整数。')
  }
  return ALU_OPERATIONS[code]!.operation
}

export function encodeAluOperation(operation: AluOperation): number {
  const meta = ALU_OPERATIONS.find((item) => item.operation === operation)
  if (!meta) throw new RangeError(`未知 ALU 操作：${operation}`)
  return meta.code
}

export function getAluOperationMeta(operation: AluOperation): AluOperationMeta {
  return ALU_OPERATIONS[encodeAluOperation(operation)]!
}

function evaluateArithmetic(
  operation: 'add' | 'adc' | 'sub' | 'sbb' | 'compare',
  inputA: number,
  inputB: number,
  carryIn: BinaryState,
): Omit<AluEvaluation, 'code' | 'flags'> & { carry: BinaryState } {
  const subtracting = operation === 'sub' || operation === 'sbb' || operation === 'compare'
  const transformedB = subtracting ? inputB ^ 0xff : inputB
  const adderCarryIn: BinaryState = subtracting
    ? (operation === 'sbb' && carryIn === 1 ? 0 : 1)
    : (operation === 'adc' ? carryIn : 0)
  const addition = rippleAdd(
    numberToAdderBits(inputA, 8),
    numberToAdderBits(transformedB, 8),
    adderCarryIn,
  )
  const result = adderBitsToNumber(addition.sumBits)
  const borrow: BinaryState = addition.carryOut === 1 ? 0 : 1
  const rawResult = subtracting
    ? inputA - inputB - (operation === 'sbb' ? carryIn : 0)
    : inputA + inputB + (operation === 'adc' ? carryIn : 0)

  return {
    operation,
    inputA,
    inputB,
    carryIn,
    result,
    rawResult,
    transformedB,
    adderCarryIn,
    carry: subtracting ? borrow : addition.carryOut,
    writeResult: operation !== 'compare',
  }
}

export function evaluateAlu(
  operation: AluOperation,
  inputA: number,
  inputB: number,
  carryIn: BinaryState = 0,
): AluEvaluation {
  assertByte(inputA, '输入 A')
  assertByte(inputB, '输入 B')

  let core: Omit<AluEvaluation, 'code' | 'flags'> & { carry: BinaryState }
  if (['add', 'adc', 'sub', 'sbb', 'compare'].includes(operation)) {
    core = evaluateArithmetic(
      operation as 'add' | 'adc' | 'sub' | 'sbb' | 'compare',
      inputA,
      inputB,
      carryIn,
    )
  } else {
    const bitsA = numberToAdderBits(inputA, 8)
    const bitsB = numberToAdderBits(inputB, 8)
    const gate = operation as 'and' | 'xor' | 'or'
    const result = adderBitsToNumber(
      bitsA.map((bit, index) => evaluateGate(gate, bit, bitsB[index]!)),
    )
    core = {
      operation,
      inputA,
      inputB,
      carryIn,
      result,
      rawResult: result,
      transformedB: inputB,
      adderCarryIn: 0,
      carry: 0,
      writeResult: true,
    }
  }

  return {
    ...core,
    code: encodeAluOperation(operation),
    flags: {
      carry: core.carry,
      zero: core.result === 0 ? 1 : 0,
      sign: core.result & 0x80 ? 1 : 0,
    },
  }
}
