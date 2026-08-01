import { describe, expect, it } from 'vitest'
import { createCpu } from './cpu'
import {
  CPU_CONNECTIONS,
  CPU_MODULES,
  advanceAssemblyStage,
  assemblyWithAllModules,
  completeCpuAssembly,
  connectCpuPorts,
  createCpuAssembly,
  disconnectCpuConnection,
  placeCpuModule,
  requiredConnectionsForTrace,
  stepAssembledCpu,
  validateAssemblyStage,
} from './cpuAssembly'

describe('CPU assembly model', () => {
  it('accepts ten correct modules and rejects a wrong slot', () => {
    const empty = createCpuAssembly()
    const wrong = placeCpuModule(empty, 'ram', 'slot-alu')
    expect(wrong.success).toBe(false)
    expect(wrong.state).toBe(empty)

    const placed = assemblyWithAllModules()
    expect(Object.keys(placed.placements)).toHaveLength(10)
    expect(validateAssemblyStage(placed, 'placement').complete).toBe(true)
  })

  it('accepts only directed required connections and keeps duplicates idempotent', () => {
    const placed = assemblyWithAllModules()
    const reversed = connectCpuPorts(placed, 'ADDRESS_BUS.DRIVER_PC', 'PC.ADDRESS_OUT')
    expect(reversed.success).toBe(false)
    expect(reversed.error).toContain('方向反了')

    const first = connectCpuPorts(placed, 'PC.ADDRESS_OUT', 'ADDRESS_BUS.DRIVER_PC')
    const duplicate = connectCpuPorts(first.state, 'PC.ADDRESS_OUT', 'ADDRESS_BUS.DRIVER_PC')
    expect(first.success).toBe(true)
    expect(duplicate.state.connections).toEqual(['addr-pc-bus'])
    expect(disconnectCpuConnection(duplicate.state, 'addr-pc-bus').connections).toEqual([])
  })

  it('requires 6 address, 9 data and 10 control connections in order', () => {
    let state = assemblyWithAllModules()
    state = advanceAssemblyStage(state).state
    expect(state.stage).toBe('address')
    for (const connection of CPU_CONNECTIONS.filter((item) => item.kind === 'address')) {
      state = connectCpuPorts(state, connection.source, connection.target).state
    }
    expect(validateAssemblyStage(state, 'address').complete).toBe(true)
    state = advanceAssemblyStage(state).state
    expect(state.stage).toBe('data')
    for (const connection of CPU_CONNECTIONS.filter((item) => item.kind === 'data')) {
      state = connectCpuPorts(state, connection.source, connection.target).state
    }
    state = advanceAssemblyStage(state).state
    expect(state.stage).toBe('control')
    for (const connection of CPU_CONNECTIONS.filter((item) => item.kind === 'control')) {
      state = connectCpuPorts(state, connection.source, connection.target).state
    }
    expect(state.connections).toHaveLength(25)
    expect(validateAssemblyStage(state, 'test').complete).toBe(true)
  })

  it('maps a fetch trace to its physical address, data and control paths', () => {
    const cpu = createCpu()
    const full = completeCpuAssembly()
    const result = stepAssembledCpu(full, cpu)
    expect(result.success).toBe(true)
    expect(requiredConnectionsForTrace(result.trace!)).toEqual(expect.arrayContaining([
      'ctrl-clock-decoder',
      'ctrl-decoder-pc-enable',
      'ctrl-decoder-ram',
      'ctrl-decoder-latches',
      'addr-pc-bus',
      'addr-bus-ram',
      'data-ram-bus',
      'data-bus-opcode',
    ]))
  })

  it('blocks the same micro-operation without a required wire and preserves CPU state', () => {
    const cpu = createCpu()
    const incomplete = completeCpuAssembly()
    incomplete.connections = incomplete.connections.filter((id) => id !== 'data-bus-opcode')
    const blocked = stepAssembledCpu(incomplete, cpu)
    expect(blocked.success).toBe(false)
    expect(blocked.cpuState).toBe(cpu)
    expect(blocked.missingConnectionIds).toContain('data-bus-opcode')

    incomplete.connections.push('data-bus-opcode')
    const continued = stepAssembledCpu(incomplete, cpu)
    expect(continued.success).toBe(true)
    expect(continued.cpuState.clockCount).toBe(1)
  })

  it('runs a fully assembled CPU to HLT and stores 7500', () => {
    const assembly = completeCpuAssembly()
    let cpu = createCpu()
    let guard = 0
    while (cpu.phase !== 'halted' && cpu.phase !== 'fault' && guard < 100) {
      const result = stepAssembledCpu(assembly, cpu)
      expect(result.success).toBe(true)
      cpu = result.cpuState
      guard += 1
    }
    expect(cpu.phase).toBe('halted')
    expect(cpu.memory[0x10]).toBe(0x4c)
    expect(cpu.memory[0x11]).toBe(0x1d)
    expect(cpu.memory[0x11]! * 256 + cpu.memory[0x10]!).toBe(7500)
  })

  it('keeps the public configuration at exactly 10 modules and 25 connections', () => {
    expect(CPU_MODULES).toHaveLength(10)
    expect(CPU_CONNECTIONS.filter((item) => item.kind === 'address')).toHaveLength(6)
    expect(CPU_CONNECTIONS.filter((item) => item.kind === 'data')).toHaveLength(9)
    expect(CPU_CONNECTIONS.filter((item) => item.kind === 'control')).toHaveLength(10)
  })
})
