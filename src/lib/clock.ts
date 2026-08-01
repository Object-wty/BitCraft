import type { BinaryState } from './logicGates'

export type ClockEdge = 'none' | 'rising' | 'falling'

export interface ClockWaveSample {
  id: number
  clock: BinaryState
  data?: BinaryState
  q?: BinaryState
  edge: ClockEdge
}

export interface EdgeCaptureResult {
  q: BinaryState
  edge: ClockEdge
  captured: boolean
}

export interface MasterSlaveState {
  master: BinaryState
  q: BinaryState
  clock: BinaryState
}

export interface RegisterCaptureResult {
  bits: BinaryState[]
  edge: ClockEdge
  captured: boolean
}

export function detectClockEdge(
  previousClock: BinaryState,
  currentClock: BinaryState,
): ClockEdge {
  if (previousClock === 0 && currentClock === 1) return 'rising'
  if (previousClock === 1 && currentClock === 0) return 'falling'
  return 'none'
}

export function updateEdgeTriggeredD(
  previousQ: BinaryState,
  data: BinaryState,
  previousClock: BinaryState,
  currentClock: BinaryState,
): EdgeCaptureResult {
  const edge = detectClockEdge(previousClock, currentClock)
  return {
    q: edge === 'rising' ? data : previousQ,
    edge,
    captured: edge === 'rising',
  }
}

export function createMasterSlaveState(
  initialQ: BinaryState = 0,
): MasterSlaveState {
  return { master: initialQ, q: initialQ, clock: 0 }
}

export function updateMasterSlaveDFF(
  previous: MasterSlaveState,
  data: BinaryState,
  currentClock: BinaryState,
): MasterSlaveState {
  const edge = detectClockEdge(previous.clock, currentClock)
  if (edge === 'rising') {
    return { master: previous.master, q: previous.master, clock: currentClock }
  }
  if (currentClock === 0) {
    return { master: data, q: previous.q, clock: currentClock }
  }
  return { ...previous, clock: currentClock }
}

export function updateMasterWhileLow(
  previous: MasterSlaveState,
  data: BinaryState,
): MasterSlaveState {
  return previous.clock === 0
    ? { ...previous, master: data }
    : previous
}

export function captureRegister(
  previousBits: readonly BinaryState[],
  dataBits: readonly BinaryState[],
  previousClock: BinaryState,
  currentClock: BinaryState,
): RegisterCaptureResult {
  if (previousBits.length !== dataBits.length || previousBits.length === 0) {
    throw new RangeError('寄存器的数据位数必须与存储位数相同且不能为空。')
  }
  const edge = detectClockEdge(previousClock, currentClock)
  return {
    bits: edge === 'rising' ? [...dataBits] : [...previousBits],
    edge,
    captured: edge === 'rising',
  }
}
