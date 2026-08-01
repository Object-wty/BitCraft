export const REGISTER_NAMES = ['A', 'B', 'C', 'D', 'E', 'H', 'L'] as const

export type RegisterName = (typeof REGISTER_NAMES)[number]
export type BusBit = 0 | 1 | 'Z' | 'X'
export type BusStatus = 'floating' | 'valid' | 'contention'

export interface BusDriver {
  source: string
  value: number
  enabled: boolean
}

export interface ResolvedBus {
  bits: BusBit[]
  value: number | null
  status: BusStatus
  activeSources: string[]
  conflictBits: number[]
}

export type RegisterArrayState = Record<RegisterName, number>

export interface RegisterClockResult {
  registers: RegisterArrayState
  written: boolean
  error: string | null
}

function maximumForWidth(width: number): number {
  return 2 ** width - 1
}

function assertWidth(width: number): void {
  if (!Number.isInteger(width) || width < 1 || width > 16) {
    throw new RangeError('总线位宽必须是 1 到 16 之间的整数。')
  }
}

function assertUnsigned(value: number, width: number, label: string): void {
  if (!Number.isInteger(value) || value < 0 || value > maximumForWidth(width)) {
    throw new RangeError(`${label}必须是 0 到 ${maximumForWidth(width)} 之间的整数。`)
  }
}

function numberToBits(value: number, width: number): Array<0 | 1> {
  return Array.from({ length: width }, (_, index) =>
    (value & 2 ** (width - index - 1)) === 0 ? 0 : 1,
  )
}

export function resolveTriStateBus(
  drivers: readonly BusDriver[],
  width = 8,
): ResolvedBus {
  assertWidth(width)
  for (const driver of drivers) assertUnsigned(driver.value, width, `${driver.source} 的输出`)

  const active = drivers.filter((driver) => driver.enabled)
  if (active.length === 0) {
    return {
      bits: Array<BusBit>(width).fill('Z'),
      value: null,
      status: 'floating',
      activeSources: [],
      conflictBits: [],
    }
  }

  if (active.length === 1) {
    return {
      bits: numberToBits(active[0]!.value, width),
      value: active[0]!.value,
      status: 'valid',
      activeSources: [active[0]!.source],
      conflictBits: [],
    }
  }

  const activeBitRows = active.map((driver) => numberToBits(driver.value, width))
  const conflictBits: number[] = []
  const bits = Array.from({ length: width }, (_, index): BusBit => {
    const first = activeBitRows[0]![index]!
    const disagrees = activeBitRows.some((row) => row[index] !== first)
    if (disagrees) {
      conflictBits.push(index)
      return 'X'
    }
    return first
  })

  return {
    bits,
    value: null,
    status: 'contention',
    activeSources: active.map((driver) => driver.source),
    conflictBits,
  }
}

export function createRegisterArray(
  initial: Partial<RegisterArrayState> = {},
): RegisterArrayState {
  const registers = Object.fromEntries(
    REGISTER_NAMES.map((name) => {
      const value = initial[name] ?? 0
      assertUnsigned(value, 8, `寄存器 ${name}`)
      return [name, value]
    }),
  ) as RegisterArrayState
  return registers
}

export function readRegister(
  registers: Readonly<RegisterArrayState>,
  name: RegisterName,
): number {
  return registers[name]
}

export function clockRegisterFromBus(
  registers: Readonly<RegisterArrayState>,
  destination: RegisterName,
  bus: ResolvedBus,
): RegisterClockResult {
  if (bus.status !== 'valid' || bus.value === null) {
    const reason = bus.status === 'floating' ? '总线处于悬空状态。' : '总线发生多个输出冲突。'
    return { registers: { ...registers }, written: false, error: `${reason} 本次时钟写入已被阻止。` }
  }

  return {
    registers: { ...registers, [destination]: bus.value },
    written: true,
    error: null,
  }
}

export function joinRegisterPair(high: number, low: number): number {
  assertUnsigned(high, 8, '高字节')
  assertUnsigned(low, 8, '低字节')
  return high * 0x100 + low
}

export function splitRegisterPair(value: number): { high: number; low: number } {
  assertUnsigned(value, 16, '16 位地址')
  return { high: Math.floor(value / 0x100), low: value & 0xff }
}

export function increment16(value: number): number {
  assertUnsigned(value, 16, '16 位地址')
  return (value + 1) & 0xffff
}

export function decrement16(value: number): number {
  assertUnsigned(value, 16, '16 位地址')
  return (value - 1 + 0x10000) & 0xffff
}
