import {
  adderBitsToNumber,
  numberToAdderBits,
  rippleAdd,
} from './adder'
import type { BinaryState } from './logicGates'
import { MEMORY_SIZE, readMemory, writeMemory } from './memoryArray'

export type AutomationPhase = 'accumulate' | 'advance' | 'halted'
export type HaltReason = 'complete' | 'missing-sentinel' | null
export type AutomationEvent = 'accumulate' | 'advance' | 'store-halt' | 'fault' | 'noop'

export interface AutomationControlSignals {
  accWrite: BinaryState
  pcIncrement: BinaryState
  memoryWrite: BinaryState
  halt: BinaryState
}

export interface AccumulatorMachineState {
  memory: number[]
  address: number
  accumulator: number
  phase: AutomationPhase
  carry: BinaryState
  clockCount: number
  haltReason: HaltReason
}

export interface MachineTrace {
  clock: number
  phase: AutomationPhase
  address: number
  operand: number
  accumulatorBefore: number
  adderResult: number
  accumulatorAfter: number
  carry: BinaryState
  event: AutomationEvent
  signals: AutomationControlSignals
}

export interface AutomationStepResult {
  state: AccumulatorMachineState
  event: AutomationEvent
  trace: MachineTrace
}

export const DEFAULT_AUTOMATION_PROGRAM: readonly number[] = Object.freeze([
  0x03, 0x05, 0x07, 0x00,
  0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00,
])

const idleSignals = (): AutomationControlSignals => ({
  accWrite: 0,
  pcIncrement: 0,
  memoryWrite: 0,
  halt: 0,
})

function validateProgram(program: readonly number[]): void {
  if (program.length !== MEMORY_SIZE) {
    throw new RangeError(`自动累加机器必须装入 ${MEMORY_SIZE} 个字节。`)
  }
  if (program.some((value) => !Number.isInteger(value) || value < 0 || value > 0xff)) {
    throw new RangeError('程序中的每一项都必须是 00 到 FF 之间的字节。')
  }
}

export function createAccumulatorMachine(
  program: readonly number[] = DEFAULT_AUTOMATION_PROGRAM,
): AccumulatorMachineState {
  validateProgram(program)
  return {
    memory: [...program],
    address: 0,
    accumulator: 0,
    phase: 'accumulate',
    carry: 0,
    clockCount: 0,
    haltReason: null,
  }
}

export function resetAccumulatorMachine(
  memory: readonly number[],
): AccumulatorMachineState {
  return createAccumulatorMachine(memory)
}

export function stepAccumulatorMachine(
  previous: AccumulatorMachineState,
): AutomationStepResult {
  validateProgram(previous.memory)
  const operand = readMemory(previous.memory, previous.address)
  const baseTrace = {
    clock: previous.clockCount,
    phase: previous.phase,
    address: previous.address,
    operand,
    accumulatorBefore: previous.accumulator,
    adderResult: previous.accumulator,
    accumulatorAfter: previous.accumulator,
    carry: previous.carry,
  }

  if (previous.phase === 'halted') {
    const trace: MachineTrace = {
      ...baseTrace,
      event: 'noop',
      signals: { ...idleSignals(), halt: 1 },
    }
    return { state: { ...previous, memory: [...previous.memory] }, event: 'noop', trace }
  }

  const nextClock = previous.clockCount + 1

  if (previous.phase === 'advance') {
    if (previous.address >= previous.memory.length - 1) {
      const state: AccumulatorMachineState = {
        ...previous,
        memory: [...previous.memory],
        phase: 'halted',
        clockCount: nextClock,
        haltReason: 'missing-sentinel',
      }
      const trace: MachineTrace = {
        ...baseTrace,
        clock: nextClock,
        event: 'fault',
        signals: { ...idleSignals(), halt: 1 },
      }
      return { state, event: 'fault', trace }
    }

    const state: AccumulatorMachineState = {
      ...previous,
      memory: [...previous.memory],
      address: previous.address + 1,
      phase: 'accumulate',
      clockCount: nextClock,
    }
    const trace: MachineTrace = {
      ...baseTrace,
      clock: nextClock,
      event: 'advance',
      signals: { ...idleSignals(), pcIncrement: 1 },
    }
    return { state, event: 'advance', trace }
  }

  if (operand === 0) {
    const memory = writeMemory(previous.memory, previous.address, previous.accumulator)
    const state: AccumulatorMachineState = {
      ...previous,
      memory,
      phase: 'halted',
      clockCount: nextClock,
      haltReason: 'complete',
    }
    const trace: MachineTrace = {
      ...baseTrace,
      clock: nextClock,
      event: 'store-halt',
      signals: { ...idleSignals(), memoryWrite: 1, halt: 1 },
    }
    return { state, event: 'store-halt', trace }
  }

  const addition = rippleAdd(
    numberToAdderBits(previous.accumulator, 8),
    numberToAdderBits(operand, 8),
  )
  const accumulator = adderBitsToNumber(addition.sumBits)
  const state: AccumulatorMachineState = {
    ...previous,
    memory: [...previous.memory],
    accumulator,
    phase: 'advance',
    carry: addition.carryOut,
    clockCount: nextClock,
  }
  const trace: MachineTrace = {
    ...baseTrace,
    clock: nextClock,
    adderResult: previous.accumulator + operand,
    accumulatorAfter: accumulator,
    carry: addition.carryOut,
    event: 'accumulate',
    signals: { ...idleSignals(), accWrite: 1 },
  }
  return { state, event: 'accumulate', trace }
}
