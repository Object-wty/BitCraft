import type { BinaryState } from './logicGates'

export const BYTE_WIDTH = 8
export const ADDRESS_WIDTH = 4
export const MEMORY_SIZE = 16

export interface HexByteParseResult {
  value: number | null
  error: string | null
}

function isByte(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 0xff
}

function assertByte(value: number): void {
  if (!isByte(value)) throw new RangeError('字节必须是 0 到 255 之间的整数。')
}

function assertAddress(memory: readonly number[], address: number): void {
  if (!Number.isInteger(address) || address < 0 || address >= memory.length) {
    throw new RangeError(`地址必须是 0 到 ${memory.length - 1} 之间的整数。`)
  }
}

export function formatHexByte(value: number): string {
  assertByte(value)
  return value.toString(16).toUpperCase().padStart(2, '0')
}

export function parseHexByte(input: string): HexByteParseResult {
  const normalized = input.trim().toUpperCase().replace(/^0X/, '')
  if (!/^[0-9A-F]{1,2}$/.test(normalized)) {
    return {
      value: null,
      error: '请输入 00 到 FF 之间的一至两位十六进制数。',
    }
  }
  return { value: Number.parseInt(normalized, 16), error: null }
}

export function createMemory(size = MEMORY_SIZE, fill = 0): number[] {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError('存储器大小必须是正整数。')
  }
  assertByte(fill)
  return Array<number>(size).fill(fill)
}

export function readMemory(memory: readonly number[], address: number): number {
  assertAddress(memory, address)
  const value = memory[address]!
  assertByte(value)
  return value
}

export function writeMemory(
  memory: readonly number[],
  address: number,
  value: number,
): number[] {
  assertAddress(memory, address)
  assertByte(value)
  const next = [...memory]
  next[address] = value
  return next
}

export function decodeAddress(
  address: number,
  addressWidth: number,
): BinaryState[] {
  if (!Number.isInteger(addressWidth) || addressWidth < 1 || addressWidth > 16) {
    throw new RangeError('地址位宽必须是 1 到 16 之间的整数。')
  }
  const lineCount = 2 ** addressWidth
  if (!Number.isInteger(address) || address < 0 || address >= lineCount) {
    throw new RangeError(`该位宽的地址必须是 0 到 ${lineCount - 1} 之间的整数。`)
  }
  return Array.from({ length: lineCount }, (_, index) =>
    index === address ? 1 : 0,
  )
}
