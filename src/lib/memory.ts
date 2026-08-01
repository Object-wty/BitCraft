import type { BinaryState } from './logicGates'

export type LatchValue = BinaryState | null
export type SRLatchMode = 'hold' | 'set' | 'reset' | 'invalid' | 'unsettled'

export interface SRLatchState {
  q: LatchValue
  qBar: LatchValue
  mode: SRLatchMode
}

export interface DInputSignals {
  set: BinaryState
  reset: BinaryState
}

export function createSRLatchState(initialQ: BinaryState = 0): SRLatchState {
  return {
    q: initialQ,
    qBar: initialQ === 1 ? 0 : 1,
    mode: 'hold',
  }
}

export function feedbackStep(
  previousQ: BinaryState,
  set: BinaryState,
  feedbackConnected: boolean,
): BinaryState {
  return set === 1 || (feedbackConnected && previousQ === 1) ? 1 : 0
}

export function updateSRLatch(
  previous: SRLatchState,
  set: BinaryState,
  reset: BinaryState,
): SRLatchState {
  if (set === 1 && reset === 1) {
    return { q: 0, qBar: 0, mode: 'invalid' }
  }
  if (set === 1) {
    return { q: 1, qBar: 0, mode: 'set' }
  }
  if (reset === 1) {
    return { q: 0, qBar: 1, mode: 'reset' }
  }
  if (previous.mode === 'invalid') {
    return { q: null, qBar: null, mode: 'unsettled' }
  }
  if (previous.q === null || previous.qBar === null) {
    return { q: null, qBar: null, mode: 'unsettled' }
  }
  return { q: previous.q, qBar: previous.qBar, mode: 'hold' }
}

export function deriveDInputs(
  data: BinaryState,
  write: BinaryState,
): DInputSignals {
  if (write === 0) return { set: 0, reset: 0 }
  return data === 1
    ? { set: 1, reset: 0 }
    : { set: 0, reset: 1 }
}

export function updateDLatch(
  previousQ: BinaryState,
  data: BinaryState,
  write: BinaryState,
): BinaryState {
  return write === 1 ? data : previousQ
}

