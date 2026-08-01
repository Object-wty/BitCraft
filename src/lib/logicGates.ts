export type BinaryState = 0 | 1
export type GateType = 'and' | 'or' | 'buffer' | 'not' | 'xor' | 'nor'

export interface TruthTableRow {
  inputA: BinaryState
  inputB?: BinaryState
  output: BinaryState
}

export interface GateDefinition {
  type: GateType
  name: string
  englishName: string
  arity: 1 | 2
  expression: string
  rule: string
  description: string
  truthTable: TruthTableRow[]
}

const binaryInputs: BinaryState[] = [0, 1]

export function evaluateGate(
  type: GateType,
  inputA: BinaryState,
  inputB: BinaryState = 0,
): BinaryState {
  switch (type) {
    case 'and':
      return inputA === 1 && inputB === 1 ? 1 : 0
    case 'or':
      return inputA === 1 || inputB === 1 ? 1 : 0
    case 'buffer':
      return inputA
    case 'not':
      return inputA === 1 ? 0 : 1
    case 'xor':
      return inputA !== inputB ? 1 : 0
    case 'nor':
      return inputA === 0 && inputB === 0 ? 1 : 0
  }
}

function createTruthTable(type: GateType, arity: 1 | 2): TruthTableRow[] {
  if (arity === 1) {
    return binaryInputs.map((inputA) => ({
      inputA,
      output: evaluateGate(type, inputA),
    }))
  }

  return binaryInputs.flatMap((inputA) =>
    binaryInputs.map((inputB) => ({
      inputA,
      inputB,
      output: evaluateGate(type, inputA, inputB),
    })),
  )
}

export const gateDefinitions: Record<GateType, GateDefinition> = {
  and: {
    type: 'and',
    name: '与门',
    englishName: 'AND',
    arity: 2,
    expression: 'Y = A · B',
    rule: '两个输入都为 1，输出才为 1。',
    description: '像两个串联开关：任意一个断开，电流都会停止。',
    truthTable: createTruthTable('and', 2),
  },
  or: {
    type: 'or',
    name: '或门',
    englishName: 'OR',
    arity: 2,
    expression: 'Y = A + B',
    rule: '至少一个输入为 1，输出就是 1。',
    description: '像两个并联开关：任何一条支路接通，电流都能到达灯泡。',
    truthTable: createTruthTable('or', 2),
  },
  buffer: {
    type: 'buffer',
    name: '缓冲器',
    englishName: 'BUFFER',
    arity: 1,
    expression: 'Y = A',
    rule: '输出原样跟随输入。',
    description: '常开继电器把输入状态传给独立的输出电路，可用于隔离和增强信号。',
    truthTable: createTruthTable('buffer', 1),
  },
  not: {
    type: 'not',
    name: '反向器',
    englishName: 'NOT',
    arity: 1,
    expression: 'Y = ¬A',
    rule: '输入为 0 时输出 1，输入为 1 时输出 0。',
    description: '常闭继电器会在输入接通时切断输出，把亮灭状态完全反转。',
    truthTable: createTruthTable('not', 1),
  },
  xor: {
    type: 'xor',
    name: '异或门',
    englishName: 'XOR',
    arity: 2,
    expression: 'Y = A ⊕ B',
    rule: '两个输入不相同时输出 1，相同时输出 0。',
    description: '异或只接受“二选一”：恰好一条输入为 1 时，输出才为 1。',
    truthTable: createTruthTable('xor', 2),
  },
  nor: {
    type: 'nor',
    name: '或非门',
    englishName: 'NOR',
    arity: 2,
    expression: 'Y = ¬(A + B)',
    rule: '两个输入都为 0，输出才为 1。',
    description: '先进行“或”，再把结果反转；输出端的小圆圈表示取反。',
    truthTable: createTruthTable('nor', 2),
  },
}

export function getTruthTable(type: GateType): TruthTableRow[] {
  return gateDefinitions[type].truthTable.map((row) => ({ ...row }))
}
