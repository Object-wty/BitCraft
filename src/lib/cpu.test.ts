import { describe, expect, it } from 'vitest'
import {
  CPU_INSTRUCTIONS,
  DEFAULT_CPU_PROGRAM,
  createCpu,
  createCpuMemory,
  decodeInstruction,
  stepCpu,
  validateControlSignals,
  type CpuControlSignals,
  type CpuState,
} from './cpu'

function runUntilHalt(initial: CpuState, limit = 200): CpuState {
  let state = initial
  for (let step = 0; step < limit && !['halted', 'fault'].includes(state.phase); step += 1) {
    state = stepCpu(state).state
  }
  return state
}

describe('CPU instruction decoder', () => {
  it('decodes the five supported Intel 8080 instructions', () => {
    expect(CPU_INSTRUCTIONS).toHaveLength(5)
    expect(decodeInstruction(0x3e)).toMatchObject({ mnemonic: 'MVI A,d8', bytes: 2 })
    expect(decodeInstruction(0xc6)).toMatchObject({ mnemonic: 'ADI d8', bytes: 2 })
    expect(decodeInstruction(0xce)).toMatchObject({ mnemonic: 'ACI d8', bytes: 2 })
    expect(decodeInstruction(0x32)).toMatchObject({ mnemonic: 'STA addr16', bytes: 3 })
    expect(decodeInstruction(0x76)).toMatchObject({ mnemonic: 'HLT', bytes: 1 })
    expect(decodeInstruction(0xff)).toBeNull()
  })

  it('creates a 64 KiB memory image and validates program bounds', () => {
    const memory = createCpuMemory(DEFAULT_CPU_PROGRAM)
    expect(memory).toHaveLength(65536)
    expect(Array.from(memory.slice(0, DEFAULT_CPU_PROGRAM.length))).toEqual(DEFAULT_CPU_PROGRAM)
    expect(() => createCpuMemory([0x76], 0x10000)).toThrow(RangeError)
  })
})

describe('CPU micro-operations', () => {
  it('fetches C6 into IR and increments PC before fetching C4', () => {
    let state = createCpu([0xc6, 0xc4, 0x76])
    let result = stepCpu(state)
    state = result.state
    expect(result.trace.action).toBe('FETCH OPCODE')
    expect(result.trace.addressBus).toMatchObject({ source: 'PC', value: 0 })
    expect(result.trace.dataBus).toMatchObject({ source: 'RAM', value: 0xc6 })
    expect(state.instructionRegister).toBe(0xc6)

    result = stepCpu(state)
    state = result.state
    expect(result.trace.action).toBe('INCREMENT PC')
    expect(state.pc).toBe(1)

    result = stepCpu(state)
    expect(result.state.operandLatch).toBe(0xc4)
    expect(result.trace.writeTarget).toBe('OPERAND LATCH')
  })

  it('computes 88 + C4 as 4C with carry', () => {
    let state = createCpu([0x3e, 0x88, 0xc6, 0xc4, 0x76])
    state = runUntilHalt(state)
    expect(state.phase).toBe('halted')
    expect(state.registers.A).toBe(0x4c)
    expect(state.flags.carry).toBe(1)
  })

  it('uses carry in ACI and writes only the selected STA address', () => {
    const program = [0x3e, 0x88, 0xc6, 0xc4, 0x3e, 0x13, 0xce, 0x09, 0x32, 0x20, 0x00, 0x76]
    const state = runUntilHalt(createCpu(program))
    expect(state.registers.A).toBe(0x1d)
    expect(state.memory[0x20]).toBe(0x1d)
    expect(state.memory[0x21]).toBe(0)
  })

  it('runs the complete program and stores 1D4C before halting', () => {
    const state = runUntilHalt(createCpu())
    expect(state.phase).toBe('halted')
    expect(state.haltReason).toBe('complete')
    expect(state.instructionAddress).toBe(0x000e)
    expect(state.memory[0x0010]).toBe(0x4c)
    expect(state.memory[0x0011]).toBe(0x1d)
    expect(state.pc).toBe(0x000f)
  })

  it('halts safely for unknown opcodes and PC overflow', () => {
    expect(stepCpu(createCpu([0xff])).state.haltReason).toBe('unknown-opcode')

    const overflow = createCpu([0x76])
    overflow.pc = 0xffff
    overflow.instructionRegister = 0x76
    overflow.phase = 'increment-pc'
    expect(stepCpu(overflow).state.haltReason).toBe('pc-overflow')
  })

  it('rejects control words with multiple bus drivers', () => {
    const idle: CpuControlSignals = {
      pcEnable: 0, ramOutEnable: 0, instructionClock: 0, operandClock: 0,
      incrementClock: 0, incrementEnable: 0, pcClock: 0, registerClock: 0,
      aluClock: 0, aluEnable: 0, accumulatorClock: 0, accumulatorEnable: 0,
      hlEnable: 0, ramWrite: 0, halt: 0,
    }
    expect(validateControlSignals({ ...idle, ramOutEnable: 1, aluEnable: 1 })).toContain('数据总线')
    expect(validateControlSignals({ ...idle, pcEnable: 1, hlEnable: 1 })).toContain('地址总线')
    expect(validateControlSignals({ ...idle, pcEnable: 1, ramOutEnable: 1 })).toBeNull()
  })
})
