import { describe, expect, it } from 'vitest'
import {
  ALU_OPERATIONS,
  decodeAluOperation,
  encodeAluOperation,
  evaluateAlu,
} from './alu'

describe('8-bit ALU', () => {
  it('maps every three-bit function code to one operation', () => {
    expect(ALU_OPERATIONS.map((item) => item.codeBits)).toEqual(['000','001','010','011','100','101','110','111'])
    for (const item of ALU_OPERATIONS) {
      expect(decodeAluOperation(item.code)).toBe(item.operation)
      expect(encodeAluOperation(item.operation)).toBe(item.code)
    }
    expect(() => decodeAluOperation(8)).toThrow(RangeError)
  })

  it('adds and adds with carry', () => {
    expect(evaluateAlu('add', 200, 100)).toMatchObject({ result: 44, rawResult: 300, flags: { carry: 1, zero: 0, sign: 0 } })
    expect(evaluateAlu('adc', 1, 2, 1)).toMatchObject({ result: 4, rawResult: 4, adderCarryIn: 1 })
  })

  it('subtracts through inverted B and reports borrow', () => {
    expect(evaluateAlu('sub', 5, 3)).toMatchObject({ result: 2, transformedB: 252, adderCarryIn: 1, flags: { carry: 0, zero: 0, sign: 0 } })
    expect(evaluateAlu('sub', 3, 5)).toMatchObject({ result: 254, rawResult: -2, flags: { carry: 1, zero: 0, sign: 1 } })
    expect(evaluateAlu('sbb', 5, 3, 1)).toMatchObject({ result: 1, rawResult: 1, adderCarryIn: 0 })
  })

  it('performs byte-wide AND, XOR and OR', () => {
    expect(evaluateAlu('and', 0xaa, 0x0f).result).toBe(0x0a)
    expect(evaluateAlu('xor', 0x55, 0xff).result).toBe(0xaa)
    expect(evaluateAlu('or', 0x80, 0x01).result).toBe(0x81)
  })

  it('compares through subtraction without requesting a result write', () => {
    expect(evaluateAlu('compare', 0x2a, 0x2a)).toMatchObject({ result: 0, writeResult: false, flags: { carry: 0, zero: 1, sign: 0 } })
    expect(evaluateAlu('compare', 1, 2)).toMatchObject({ writeResult: false, flags: { carry: 1, zero: 0, sign: 1 } })
  })

  it('validates both byte inputs', () => {
    expect(() => evaluateAlu('add', -1, 0)).toThrow(RangeError)
    expect(() => evaluateAlu('add', 0, 256)).toThrow(RangeError)
  })
})
