import { evaluateAlu, type AluFlags } from './alu'
import type { BinaryState } from './logicGates'
import {
  createRegisterArray,
  increment16,
  joinRegisterPair,
  type RegisterArrayState,
} from './registerBus'

export const CPU_MEMORY_SIZE = 0x10000

export type CpuOpcode = 0x3e | 0xc6 | 0xce | 0x32 | 0x76
export type CpuPhase =
  | 'fetch-opcode'
  | 'increment-pc'
  | 'fetch-operand'
  | 'execute'
  | 'halted'
  | 'fault'
export type CpuHaltReason = 'complete' | 'unknown-opcode' | 'pc-overflow' | 'bus-contention' | null

export interface CpuInstruction {
  opcode: CpuOpcode
  mnemonic: 'MVI A,d8' | 'ADI d8' | 'ACI d8' | 'STA addr16' | 'HLT'
  shortName: 'MVI' | 'ADI' | 'ACI' | 'STA' | 'HLT'
  bytes: 1 | 2 | 3
  description: string
}

export interface CpuControlSignals {
  pcEnable: BinaryState
  ramOutEnable: BinaryState
  instructionClock: BinaryState
  operandClock: BinaryState
  incrementClock: BinaryState
  incrementEnable: BinaryState
  pcClock: BinaryState
  registerClock: BinaryState
  aluClock: BinaryState
  aluEnable: BinaryState
  accumulatorClock: BinaryState
  accumulatorEnable: BinaryState
  hlEnable: BinaryState
  ramWrite: BinaryState
  halt: BinaryState
}

export interface CpuBusSnapshot {
  source: string
  value: number
  width: 8 | 16
}

export interface CpuState {
  memory: Uint8Array
  pc: number
  instructionAddress: number
  instructionRegister: number | null
  operandLatch: number | null
  operandBytes: number[]
  phase: CpuPhase
  executionStep: number
  registers: RegisterArrayState
  aluLatch: number | null
  flags: AluFlags
  clockCount: number
  haltReason: CpuHaltReason
}

export interface CpuTrace {
  clock: number
  phase: CpuPhase
  action: string
  opcode: number | null
  mnemonic: string
  pcBefore: number
  pcAfter: number
  addressBus: CpuBusSnapshot | null
  dataBus: CpuBusSnapshot | null
  writeTarget: string | null
  memoryWrite: { address: number; value: number } | null
  controls: CpuControlSignals
  explanation: string
}

export interface CpuStepResult {
  state: CpuState
  trace: CpuTrace
}

export const CPU_INSTRUCTIONS: readonly CpuInstruction[] = Object.freeze([
  { opcode: 0x3e, mnemonic: 'MVI A,d8', shortName: 'MVI', bytes: 2, description: '将下一字节装入累加器 A。' },
  { opcode: 0xc6, mnemonic: 'ADI d8', shortName: 'ADI', bytes: 2, description: '累加器加立即数。' },
  { opcode: 0xce, mnemonic: 'ACI d8', shortName: 'ACI', bytes: 2, description: '累加器加立即数和 Carry。' },
  { opcode: 0x32, mnemonic: 'STA addr16', shortName: 'STA', bytes: 3, description: '将累加器写入一个 16 位地址。' },
  { opcode: 0x76, mnemonic: 'HLT', shortName: 'HLT', bytes: 1, description: '停止取指和执行。' },
])

export const DEFAULT_CPU_PROGRAM: readonly number[] = Object.freeze([
  0x3e, 0x88,
  0xc6, 0xc4,
  0x32, 0x10, 0x00,
  0x3e, 0x13,
  0xce, 0x09,
  0x32, 0x11, 0x00,
  0x76,
])

export function decodeInstruction(opcode: number): CpuInstruction | null {
  if (!Number.isInteger(opcode) || opcode < 0 || opcode > 0xff) return null
  return CPU_INSTRUCTIONS.find((instruction) => instruction.opcode === opcode) ?? null
}

export function createCpuMemory(
  program: readonly number[] = DEFAULT_CPU_PROGRAM,
  startAddress = 0,
): Uint8Array {
  if (!Number.isInteger(startAddress) || startAddress < 0 || startAddress >= CPU_MEMORY_SIZE) {
    throw new RangeError('程序起始地址必须是 0000 到 FFFF。')
  }
  if (startAddress + program.length > CPU_MEMORY_SIZE) {
    throw new RangeError('程序超出了 16 位地址空间。')
  }
  if (program.some((byte) => !Number.isInteger(byte) || byte < 0 || byte > 0xff)) {
    throw new RangeError('程序中的每一项都必须是 00 到 FF 之间的字节。')
  }
  const memory = new Uint8Array(CPU_MEMORY_SIZE)
  memory.set(program, startAddress)
  return memory
}

export function createCpu(
  program: readonly number[] = DEFAULT_CPU_PROGRAM,
): CpuState {
  return createCpuFromMemory(createCpuMemory(program))
}

function createCpuFromMemory(memory: Uint8Array): CpuState {
  if (memory.length !== CPU_MEMORY_SIZE) {
    throw new RangeError('CPU 内存必须恰好为 64 KiB。')
  }
  return {
    memory: new Uint8Array(memory),
    pc: 0,
    instructionAddress: 0,
    instructionRegister: null,
    operandLatch: null,
    operandBytes: [],
    phase: 'fetch-opcode',
    executionStep: 0,
    registers: createRegisterArray(),
    aluLatch: null,
    flags: { carry: 0, zero: 0, sign: 0 },
    clockCount: 0,
    haltReason: null,
  }
}

export function resetCpu(memory: Uint8Array): CpuState {
  return createCpuFromMemory(memory)
}

function idleControls(overrides: Partial<CpuControlSignals> = {}): CpuControlSignals {
  return {
    pcEnable: 0,
    ramOutEnable: 0,
    instructionClock: 0,
    operandClock: 0,
    incrementClock: 0,
    incrementEnable: 0,
    pcClock: 0,
    registerClock: 0,
    aluClock: 0,
    aluEnable: 0,
    accumulatorClock: 0,
    accumulatorEnable: 0,
    hlEnable: 0,
    ramWrite: 0,
    halt: 0,
    ...overrides,
  }
}

export function validateControlSignals(signals: CpuControlSignals): string | null {
  const dataDrivers = [
    signals.ramOutEnable && 'RAM',
    signals.aluEnable && 'ALU',
    signals.accumulatorEnable && 'ACC',
  ].filter(Boolean)
  const addressDrivers = [
    signals.pcEnable && 'PC',
    signals.incrementEnable && 'INCREMENTER',
    signals.hlEnable && 'HL',
  ].filter(Boolean)
  if (dataDrivers.length > 1) return `数据总线同时被 ${dataDrivers.join('、')} 驱动。`
  if (addressDrivers.length > 1) return `地址总线同时被 ${addressDrivers.join('、')} 驱动。`
  return null
}

function instructionForState(state: CpuState): CpuInstruction | null {
  return state.instructionRegister === null ? null : decodeInstruction(state.instructionRegister)
}

function makeTrace(
  state: CpuState,
  next: CpuState,
  action: string,
  explanation: string,
  controls: CpuControlSignals,
  addressBus: CpuBusSnapshot | null,
  dataBus: CpuBusSnapshot | null,
  writeTarget: string | null = null,
  memoryWrite: CpuTrace['memoryWrite'] = null,
): CpuTrace {
  const instruction = instructionForState(next) ?? instructionForState(state)
  return {
    clock: next.clockCount,
    phase: state.phase,
    action,
    opcode: next.instructionRegister ?? state.instructionRegister,
    mnemonic: instruction?.mnemonic ?? 'UNKNOWN',
    pcBefore: state.pc,
    pcAfter: next.pc,
    addressBus,
    dataBus,
    writeTarget,
    memoryWrite,
    controls,
    explanation,
  }
}

function faultStep(
  state: CpuState,
  reason: Exclude<CpuHaltReason, 'complete' | null>,
  explanation: string,
  controls = idleControls({ halt: 1 }),
): CpuStepResult {
  const next: CpuState = {
    ...state,
    memory: state.memory,
    registers: { ...state.registers },
    phase: 'fault',
    clockCount: state.clockCount + 1,
    haltReason: reason,
  }
  return {
    state: next,
    trace: makeTrace(state, next, 'FAULT', explanation, controls, null, null),
  }
}

export function stepCpu(state: CpuState): CpuStepResult {
  if (state.phase === 'halted' || state.phase === 'fault') {
    const controls = idleControls({ halt: 1 })
    const next = { ...state, memory: state.memory, registers: { ...state.registers } }
    return {
      state: next,
      trace: makeTrace(state, next, 'NOOP', 'CPU 已经停机，不再产生新的控制脉冲。', controls, null, null),
    }
  }

  if (state.phase === 'fetch-opcode') {
    const opcode = state.memory[state.pc]!
    const instruction = decodeInstruction(opcode)
    const controls = idleControls({ pcEnable: 1, ramOutEnable: 1, instructionClock: 1 })
    const conflict = validateControlSignals(controls)
    if (conflict) return faultStep(state, 'bus-contention', conflict, controls)
    const next: CpuState = {
      ...state,
      memory: state.memory,
      instructionAddress: state.pc,
      instructionRegister: opcode,
      operandLatch: null,
      operandBytes: [],
      aluLatch: null,
      phase: instruction ? 'increment-pc' : 'fault',
      executionStep: 0,
      clockCount: state.clockCount + 1,
      haltReason: instruction ? null : 'unknown-opcode',
      registers: { ...state.registers },
    }
    const explanation = instruction
      ? `PC 把 ${formatHexWord(state.pc)} 放上地址总线，RAM 返回 ${formatHexByte(opcode)}，IR 在时钟沿记住它并译为 ${instruction.mnemonic}。`
      : `RAM 返回了未实现的操作码 ${formatHexByte(opcode)}；译码器无法生成安全控制序列，CPU 停机。`
    return {
      state: next,
      trace: makeTrace(
        state,
        next,
        instruction ? 'FETCH OPCODE' : 'UNKNOWN OPCODE',
        explanation,
        instruction ? controls : { ...controls, halt: 1 },
        { source: 'PC', value: state.pc, width: 16 },
        { source: 'RAM', value: opcode, width: 8 },
        'INSTRUCTION REGISTER',
      ),
    }
  }

  if (state.phase === 'increment-pc') {
    if (state.pc === 0xffff) {
      return faultStep(state, 'pc-overflow', 'PC 已到 FFFF，下一字节超出本章允许的顺序程序范围。')
    }
    const instruction = instructionForState(state)!
    const nextPc = increment16(state.pc)
    const needsOperand = state.operandBytes.length < instruction.bytes - 1
    const controls = idleControls({ incrementClock: 1, incrementEnable: 1, pcClock: 1 })
    const conflict = validateControlSignals(controls)
    if (conflict) return faultStep(state, 'bus-contention', conflict, controls)
    const next: CpuState = {
      ...state,
      memory: state.memory,
      pc: nextPc,
      phase: needsOperand ? 'fetch-operand' : 'execute',
      clockCount: state.clockCount + 1,
      registers: { ...state.registers },
    }
    return {
      state: next,
      trace: makeTrace(
        state,
        next,
        'INCREMENT PC',
        `递增器把 ${formatHexWord(state.pc)} 加一得到 ${formatHexWord(nextPc)}，PC 只在自己的时钟沿保存新地址。`,
        controls,
        { source: 'INCREMENTER', value: nextPc, width: 16 },
        null,
        'PROGRAM COUNTER',
      ),
    }
  }

  if (state.phase === 'fetch-operand') {
    const instruction = instructionForState(state)!
    const byte = state.memory[state.pc]!
    const operandIndex = state.operandBytes.length
    const operandBytes = [...state.operandBytes, byte]
    const registers = { ...state.registers }
    let writeTarget = 'OPERAND LATCH'
    const extraSignals: Partial<CpuControlSignals> = {}
    if (instruction.opcode === 0x32) {
      if (operandIndex === 0) {
        registers.L = byte
        writeTarget = 'REGISTER L / ADDRESS LOW'
      } else {
        registers.H = byte
        writeTarget = 'REGISTER H / ADDRESS HIGH'
      }
      extraSignals.registerClock = 1
    }
    const controls = idleControls({ pcEnable: 1, ramOutEnable: 1, operandClock: 1, ...extraSignals })
    const conflict = validateControlSignals(controls)
    if (conflict) return faultStep(state, 'bus-contention', conflict, controls)
    const next: CpuState = {
      ...state,
      memory: state.memory,
      operandLatch: byte,
      operandBytes,
      registers,
      phase: 'increment-pc',
      clockCount: state.clockCount + 1,
    }
    const role = instruction.opcode === 0x32
      ? (operandIndex === 0 ? '地址低字节' : '地址高字节')
      : '立即数'
    return {
      state: next,
      trace: makeTrace(
        state,
        next,
        `FETCH ${role.toUpperCase()}`,
        `PC 指向 ${formatHexWord(state.pc)}，RAM 把 ${formatHexByte(byte)} 作为${role}送上数据总线，由 ${writeTarget} 在时钟沿保存。`,
        controls,
        { source: 'PC', value: state.pc, width: 16 },
        { source: 'RAM', value: byte, width: 8 },
        writeTarget,
      ),
    }
  }

  const instruction = instructionForState(state)!
  if (instruction.opcode === 0x76) {
    const controls = idleControls({ halt: 1 })
    const next: CpuState = {
      ...state,
      memory: state.memory,
      registers: { ...state.registers },
      phase: 'halted',
      clockCount: state.clockCount + 1,
      haltReason: 'complete',
    }
    return {
      state: next,
      trace: makeTrace(state, next, 'HALT', 'HLT 让控制器停止生成新的取指和执行脉冲。', controls, null, null, 'CONTROL UNIT'),
    }
  }

  if (instruction.opcode === 0x3e) {
    const value = state.operandBytes[0]!
    const controls = idleControls({ accumulatorClock: 1 })
    const next: CpuState = {
      ...state,
      memory: state.memory,
      registers: { ...state.registers, A: value },
      phase: 'fetch-opcode',
      clockCount: state.clockCount + 1,
    }
    return {
      state: next,
      trace: makeTrace(
        state,
        next,
        'EXECUTE MVI',
        `立即数锁存器把 ${formatHexByte(value)} 送上数据总线，ACC CLOCK 让 A 保存它；运算标志保持不变。`,
        controls,
        null,
        { source: 'OPERAND LATCH', value, width: 8 },
        'ACCUMULATOR A',
      ),
    }
  }

  if (instruction.opcode === 0xc6 || instruction.opcode === 0xce) {
    const operand = state.operandBytes[0]!
    if (state.executionStep === 0) {
      const operation = instruction.opcode === 0xce ? 'adc' : 'add'
      const evaluation = evaluateAlu(operation, state.registers.A, operand, state.flags.carry)
      const controls = idleControls({ aluClock: 1 })
      const next: CpuState = {
        ...state,
        memory: state.memory,
        registers: { ...state.registers },
        aluLatch: evaluation.result,
        flags: evaluation.flags,
        executionStep: 1,
        clockCount: state.clockCount + 1,
      }
      const carryTerm = instruction.opcode === 0xce ? ` + CY(${state.flags.carry})` : ''
      return {
        state: next,
        trace: makeTrace(
          state,
          next,
          `EXECUTE ${instruction.shortName} / ALU`,
          `ALU CLOCK 保存运算：${formatHexByte(state.registers.A)} + ${formatHexByte(operand)}${carryTerm} = ${evaluation.rawResult.toString(16).toUpperCase().padStart(3, '0')}；低八位候选为 ${formatHexByte(evaluation.result)}。`,
          controls,
          null,
          { source: 'OPERAND LATCH', value: operand, width: 8 },
          'ALU LATCH + FLAGS',
        ),
      }
    }

    const result = state.aluLatch!
    const controls = idleControls({ aluEnable: 1, accumulatorClock: 1 })
    const conflict = validateControlSignals(controls)
    if (conflict) return faultStep(state, 'bus-contention', conflict, controls)
    const next: CpuState = {
      ...state,
      memory: state.memory,
      registers: { ...state.registers, A: result },
      phase: 'fetch-opcode',
      executionStep: 0,
      clockCount: state.clockCount + 1,
    }
    return {
      state: next,
      trace: makeTrace(
        state,
        next,
        `EXECUTE ${instruction.shortName} / WRITE BACK`,
        `ALU ENABLE 把 ${formatHexByte(result)} 送上数据总线，ACC CLOCK 让 A 在时钟沿保存结果。`,
        controls,
        null,
        { source: 'ALU', value: result, width: 8 },
        'ACCUMULATOR A',
      ),
    }
  }

  const address = joinRegisterPair(state.registers.H, state.registers.L)
  const value = state.registers.A
  const memory = new Uint8Array(state.memory)
  memory[address] = value
  const controls = idleControls({ accumulatorEnable: 1, hlEnable: 1, ramWrite: 1 })
  const conflict = validateControlSignals(controls)
  if (conflict) return faultStep(state, 'bus-contention', conflict, controls)
  const next: CpuState = {
    ...state,
    memory,
    registers: { ...state.registers },
    phase: 'fetch-opcode',
    clockCount: state.clockCount + 1,
  }
  return {
    state: next,
    trace: makeTrace(
      state,
      next,
      'EXECUTE STA',
      `HL 把 ${formatHexWord(address)} 送上地址总线，A 把 ${formatHexByte(value)} 送上数据总线，RAM WRITE 只覆盖这个地址。`,
      controls,
      { source: 'HL', value: address, width: 16 },
      { source: 'ACC', value, width: 8 },
      `RAM[${formatHexWord(address)}]`,
      { address, value },
    ),
  }
}

export function formatHexByte(value: number): string {
  return value.toString(16).toUpperCase().padStart(2, '0')
}

export function formatHexWord(value: number): string {
  return value.toString(16).toUpperCase().padStart(4, '0')
}
