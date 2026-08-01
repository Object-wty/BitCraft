import { describe, expect, it } from 'vitest'
import { evaluateGate, gateDefinitions, getTruthTable } from './logicGates'

describe('logic gates', () => {
  it('计算与门的全部输入组合', () => {
    expect(evaluateGate('and', 0, 0)).toBe(0)
    expect(evaluateGate('and', 0, 1)).toBe(0)
    expect(evaluateGate('and', 1, 0)).toBe(0)
    expect(evaluateGate('and', 1, 1)).toBe(1)
  })

  it('计算或门的全部输入组合', () => {
    expect(evaluateGate('or', 0, 0)).toBe(0)
    expect(evaluateGate('or', 0, 1)).toBe(1)
    expect(evaluateGate('or', 1, 0)).toBe(1)
    expect(evaluateGate('or', 1, 1)).toBe(1)
  })

  it('让缓冲器传递输入并让反向器翻转输入', () => {
    expect(evaluateGate('buffer', 0)).toBe(0)
    expect(evaluateGate('buffer', 1)).toBe(1)
    expect(evaluateGate('not', 0)).toBe(1)
    expect(evaluateGate('not', 1)).toBe(0)
  })

  it('仅在两个输入不同时让异或门输出 1', () => {
    expect(evaluateGate('xor', 0, 0)).toBe(0)
    expect(evaluateGate('xor', 0, 1)).toBe(1)
    expect(evaluateGate('xor', 1, 0)).toBe(1)
    expect(evaluateGate('xor', 1, 1)).toBe(0)
  })

  it('仅在两个输入都为 0 时让或非门输出 1', () => {
    expect(evaluateGate('nor', 0, 0)).toBe(1)
    expect(evaluateGate('nor', 0, 1)).toBe(0)
    expect(evaluateGate('nor', 1, 0)).toBe(0)
    expect(evaluateGate('nor', 1, 1)).toBe(0)
  })

  it('按输入数量生成真值表并返回独立副本', () => {
    const andTable = getTruthTable('and')
    const notTable = getTruthTable('not')

    expect(andTable).toHaveLength(4)
    expect(notTable).toEqual([
      { inputA: 0, output: 1 },
      { inputA: 1, output: 0 },
    ])

    andTable[0]!.output = 1
    expect(gateDefinitions.and.truthTable[0]!.output).toBe(0)
  })
})
