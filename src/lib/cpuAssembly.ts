import { stepCpu, type CpuState, type CpuTrace } from './cpu'

export type CpuModuleId =
  | 'ram'
  | 'pc'
  | 'incrementer'
  | 'latches'
  | 'decoder'
  | 'register-array'
  | 'alu'
  | 'clock'
  | 'data-bus'
  | 'address-bus'

export type AssemblyStage = 'placement' | 'address' | 'data' | 'control' | 'test' | 'complete'
export type ConnectionKind = 'address' | 'data' | 'control'
export type CpuPortId = string

export interface CpuModuleConfig {
  id: CpuModuleId
  slotId: string
  shortName: string
  name: string
  role: string
  neighbor: string
}

export interface CpuConnectionConfig {
  id: string
  kind: ConnectionKind
  source: CpuPortId
  target: CpuPortId
  label: string
  detail: string
}

export interface CpuAssemblyState {
  stage: AssemblyStage
  placements: Partial<Record<CpuModuleId, string>>
  connections: string[]
}

export interface AssemblyActionResult {
  state: CpuAssemblyState
  success: boolean
  error: string | null
  connectionId?: string
}

export interface AssemblyValidation {
  complete: boolean
  missingModules: CpuModuleId[]
  missingConnections: string[]
  message: string
}

export interface AssembledCpuStepResult {
  cpuState: CpuState
  trace: CpuTrace | null
  success: boolean
  missingConnectionIds: string[]
  error: string | null
}

export const CPU_MODULES: readonly CpuModuleConfig[] = Object.freeze([
  { id: 'ram', slotId: 'slot-ram', shortName: 'RAM', name: '64 KiB 内存', role: '按地址读写字节', neighbor: '靠近地址总线与数据总线' },
  { id: 'pc', slotId: 'slot-pc', shortName: 'PC', name: '程序计数器', role: '保存下一字节地址', neighbor: '靠近递增器与地址总线' },
  { id: 'incrementer', slotId: 'slot-incrementer', shortName: '+1', name: '16 位递增器', role: '让 PC 前进一格', neighbor: '紧挨程序计数器' },
  { id: 'latches', slotId: 'slot-latches', shortName: 'IR / OP', name: '指令与操作数锁存器', role: '记住操作码和操作数', neighbor: '位于 RAM 与译码器之间' },
  { id: 'decoder', slotId: 'slot-decoder', shortName: 'DEC', name: '指令译码器', role: '按步骤发出控制信号', neighbor: '靠近时钟和控制线束' },
  { id: 'register-array', slotId: 'slot-register-array', shortName: 'REG', name: '寄存器阵列', role: '保存 A、H、L 等字节', neighbor: '靠近 ALU 与两条总线' },
  { id: 'alu', slotId: 'slot-alu', shortName: 'ALU', name: '算术逻辑单元', role: '执行 ADD 与 ADC', neighbor: '紧挨寄存器阵列' },
  { id: 'clock', slotId: 'slot-clock', shortName: 'CLK', name: '系统时钟', role: '发出一个个微操作脉冲', neighbor: '靠近指令译码器' },
  { id: 'data-bus', slotId: 'slot-data-bus', shortName: 'DATA', name: '8 位数据总线', role: '传送一个字节', neighbor: '横贯 RAM、锁存器、寄存器和 ALU' },
  { id: 'address-bus', slotId: 'slot-address-bus', shortName: 'ADDR', name: '16 位地址总线', role: '指定内存位置', neighbor: '横贯 PC、递增器、HL 与 RAM' },
])

export const CPU_CONNECTIONS: readonly CpuConnectionConfig[] = Object.freeze([
  { id: 'addr-pc-bus', kind: 'address', source: 'PC.ADDRESS_OUT', target: 'ADDRESS_BUS.DRIVER_PC', label: 'PC → 地址总线', detail: 'PC 把下一字节地址放上总线' },
  { id: 'addr-inc-bus', kind: 'address', source: 'INCREMENTER.ADDRESS_OUT', target: 'ADDRESS_BUS.DRIVER_INCREMENT', label: '递增器 → 地址总线', detail: '递增后的地址回到共享线路' },
  { id: 'addr-hl-bus', kind: 'address', source: 'REGISTER_ARRAY.HL_OUT', target: 'ADDRESS_BUS.DRIVER_HL', label: 'HL → 地址总线', detail: 'STA 用 H:L 指定写入地址' },
  { id: 'addr-bus-ram', kind: 'address', source: 'ADDRESS_BUS.READ', target: 'RAM.ADDRESS_IN', label: '地址总线 → RAM', detail: 'RAM 接收要访问的位置' },
  { id: 'addr-bus-inc', kind: 'address', source: 'ADDRESS_BUS.READ', target: 'INCREMENTER.ADDRESS_IN', label: '地址总线 → 递增器', detail: '递增器读取旧地址' },
  { id: 'addr-bus-pc', kind: 'address', source: 'ADDRESS_BUS.READ', target: 'PC.ADDRESS_IN', label: '地址总线 → PC', detail: 'PC 在时钟沿保存新地址' },

  { id: 'data-ram-bus', kind: 'data', source: 'RAM.DATA_OUT', target: 'DATA_BUS.DRIVER_RAM', label: 'RAM → 数据总线', detail: '内存把读出的字节送上总线' },
  { id: 'data-alu-bus', kind: 'data', source: 'ALU.RESULT_OUT', target: 'DATA_BUS.DRIVER_ALU', label: 'ALU → 数据总线', detail: '运算结果等待写回' },
  { id: 'data-acc-bus', kind: 'data', source: 'REGISTER_ARRAY.ACC_OUT', target: 'DATA_BUS.DRIVER_ACC', label: 'ACC → 数据总线', detail: '累加器把结果送往 RAM' },
  { id: 'data-operand-bus', kind: 'data', source: 'LATCHES.OPERAND_OUT', target: 'DATA_BUS.DRIVER_OPERAND', label: '操作数 → 数据总线', detail: '立即数送给 ALU 或 ACC' },
  { id: 'data-bus-opcode', kind: 'data', source: 'DATA_BUS.READ', target: 'LATCHES.OPCODE_IN', label: '数据总线 → 操作码锁存器', detail: 'IR 记住取出的指令字节' },
  { id: 'data-bus-operand', kind: 'data', source: 'DATA_BUS.READ', target: 'LATCHES.OPERAND_IN', label: '数据总线 → 操作数锁存器', detail: '保存紧随指令的立即数' },
  { id: 'data-bus-registers', kind: 'data', source: 'DATA_BUS.READ', target: 'REGISTER_ARRAY.DATA_IN', label: '数据总线 → 寄存器阵列', detail: 'A、H、L 在时钟沿接收字节' },
  { id: 'data-bus-alu', kind: 'data', source: 'DATA_BUS.READ', target: 'ALU.OPERAND_IN', label: '数据总线 → ALU', detail: 'ALU 接收第二个运算数' },
  { id: 'data-bus-ram', kind: 'data', source: 'DATA_BUS.READ', target: 'RAM.DATA_IN', label: '数据总线 → RAM', detail: 'STA 把累加器写入内存' },

  { id: 'ctrl-clock-decoder', kind: 'control', source: 'CLOCK.PULSE', target: 'DECODER.CLOCK', label: 'CLOCK → 译码器', detail: '每个脉冲推进一个微操作' },
  { id: 'ctrl-decoder-pc-enable', kind: 'control', source: 'DECODER.PC_ENABLE', target: 'PC.ENABLE', label: 'PC ENABLE', detail: '允许 PC 驱动地址总线' },
  { id: 'ctrl-decoder-pc-clock', kind: 'control', source: 'DECODER.PC_CLOCK', target: 'PC.CLOCK', label: 'PC CLOCK', detail: '让 PC 保存递增后的地址' },
  { id: 'ctrl-decoder-inc-enable', kind: 'control', source: 'DECODER.INCREMENT_ENABLE', target: 'INCREMENTER.ENABLE', label: 'INCREMENT ENABLE', detail: '让递增器驱动地址总线' },
  { id: 'ctrl-decoder-inc-clock', kind: 'control', source: 'DECODER.INCREMENT_CLOCK', target: 'INCREMENTER.CLOCK', label: 'INCREMENT CLOCK', detail: '让递增器读取当前地址' },
  { id: 'ctrl-decoder-ram', kind: 'control', source: 'DECODER.RAM_CONTROL', target: 'RAM.CONTROL', label: 'RAM CONTROL', detail: '包含 RAM OUT 与 RAM WRITE' },
  { id: 'ctrl-decoder-latches', kind: 'control', source: 'DECODER.IR_CLOCKS', target: 'LATCHES.CLOCK', label: 'IR / OP CLOCKS', detail: '包含操作码与操作数锁存脉冲' },
  { id: 'ctrl-decoder-registers', kind: 'control', source: 'DECODER.REG_CONTROL', target: 'REGISTER_ARRAY.CONTROL', label: 'REGISTER CONTROL', detail: '包含寄存器、ACC 与 HL 控制' },
  { id: 'ctrl-decoder-alu', kind: 'control', source: 'DECODER.ALU_CONTROL', target: 'ALU.CONTROL', label: 'ALU CONTROL', detail: '包含 ALU CLOCK 与 ENABLE' },
  { id: 'ctrl-decoder-halt', kind: 'control', source: 'DECODER.HALT', target: 'CLOCK.HALT', label: 'HALT', detail: '停止系统时钟' },
])

const moduleById = new Map(CPU_MODULES.map((module) => [module.id, module]))
const connectionById = new Map(CPU_CONNECTIONS.map((connection) => [connection.id, connection]))

export function createCpuAssembly(): CpuAssemblyState {
  return { stage: 'placement', placements: {}, connections: [] }
}

function cloneAssembly(state: CpuAssemblyState): CpuAssemblyState {
  return { stage: state.stage, placements: { ...state.placements }, connections: [...state.connections] }
}

export function placeCpuModule(
  state: CpuAssemblyState,
  moduleId: CpuModuleId,
  slotId: string,
): AssemblyActionResult {
  const module = moduleById.get(moduleId)
  if (!module) return { state, success: false, error: '未知部件，不能放入机箱。' }
  if (module.slotId !== slotId) {
    return { state, success: false, error: `${module.name} 放错位置：${module.neighbor}。` }
  }
  if (state.placements[moduleId] === slotId) {
    return { state, success: true, error: null }
  }
  const occupied = Object.entries(state.placements).find(([, placedSlot]) => placedSlot === slotId)
  if (occupied) return { state, success: false, error: '这个插槽已经有部件。' }
  const next = cloneAssembly(state)
  next.placements[moduleId] = slotId
  return { state: next, success: true, error: null }
}

export function removeCpuModule(state: CpuAssemblyState, moduleId: CpuModuleId): CpuAssemblyState {
  if (!(moduleId in state.placements)) return state
  const next = cloneAssembly(state)
  delete next.placements[moduleId]
  next.stage = 'placement'
  next.connections = []
  return next
}

function allModulesPlaced(state: CpuAssemblyState): boolean {
  return CPU_MODULES.every((module) => state.placements[module.id] === module.slotId)
}

export function connectCpuPorts(
  state: CpuAssemblyState,
  sourcePort: CpuPortId,
  targetPort: CpuPortId,
): AssemblyActionResult {
  if (!allModulesPlaced(state)) {
    return { state, success: false, error: '先把十个部件全部放进正确插槽。' }
  }
  const connection = CPU_CONNECTIONS.find((item) => item.source === sourcePort && item.target === targetPort)
  if (!connection) {
    const reversed = CPU_CONNECTIONS.find((item) => item.source === targetPort && item.target === sourcePort)
    return {
      state,
      success: false,
      error: reversed ? '线路方向反了：请从输出端连接到输入端。' : '这两个端口不应该直接相连。',
    }
  }
  if (state.connections.includes(connection.id)) {
    return { state, success: true, error: null, connectionId: connection.id }
  }
  const next = cloneAssembly(state)
  next.connections.push(connection.id)
  return { state: next, success: true, error: null, connectionId: connection.id }
}

export function disconnectCpuConnection(state: CpuAssemblyState, connectionId: string): CpuAssemblyState {
  if (!state.connections.includes(connectionId)) return state
  const next = cloneAssembly(state)
  next.connections = next.connections.filter((id) => id !== connectionId)
  if (next.stage === 'complete') next.stage = 'test'
  return next
}

function kindsForStage(stage: AssemblyStage): ConnectionKind[] {
  if (stage === 'address') return ['address']
  if (stage === 'data') return ['address', 'data']
  if (stage === 'control' || stage === 'test' || stage === 'complete') return ['address', 'data', 'control']
  return []
}

export function validateAssemblyStage(state: CpuAssemblyState, stage: AssemblyStage): AssemblyValidation {
  const missingModules = CPU_MODULES.filter((module) => state.placements[module.id] !== module.slotId).map((module) => module.id)
  const kinds = kindsForStage(stage)
  const missingConnections = CPU_CONNECTIONS
    .filter((connection) => kinds.includes(connection.kind) && !state.connections.includes(connection.id))
    .map((connection) => connection.id)
  const complete = missingModules.length === 0 && missingConnections.length === 0
  const message = missingModules.length
    ? `还有 ${missingModules.length} 个部件没有进入正确插槽。`
    : missingConnections.length
      ? `还缺 ${missingConnections.length} 条${stage === 'address' ? '地址线' : stage === 'data' ? '地址或数据线' : '必需线路'}。`
      : stage === 'placement'
        ? '十个部件已经就位，可以开始连接地址线路。'
        : '本阶段诊断通过。'
  return { complete, missingModules, missingConnections, message }
}

export function advanceAssemblyStage(state: CpuAssemblyState): AssemblyActionResult {
  const order: AssemblyStage[] = ['placement', 'address', 'data', 'control', 'test', 'complete']
  const validation = validateAssemblyStage(state, state.stage)
  if (!validation.complete) return { state, success: false, error: validation.message }
  const next = cloneAssembly(state)
  next.stage = order[Math.min(order.indexOf(state.stage) + 1, order.length - 1)]!
  return { state: next, success: true, error: null }
}

export function resetConnectionsByKind(state: CpuAssemblyState, kind: ConnectionKind): CpuAssemblyState {
  const ids = new Set(CPU_CONNECTIONS.filter((connection) => connection.kind === kind).map((connection) => connection.id))
  const next = cloneAssembly(state)
  next.connections = next.connections.filter((id) => !ids.has(id))
  return next
}

function addRequired(target: Set<string>, ...ids: string[]) {
  ids.forEach((id) => target.add(id))
}

export function requiredConnectionsForTrace(trace: CpuTrace): string[] {
  const required = new Set<string>(['ctrl-clock-decoder'])
  const controls = trace.controls

  if (controls.pcEnable) required.add('ctrl-decoder-pc-enable')
  if (controls.pcClock) required.add('ctrl-decoder-pc-clock')
  if (controls.incrementEnable) required.add('ctrl-decoder-inc-enable')
  if (controls.incrementClock) required.add('ctrl-decoder-inc-clock')
  if (controls.ramOutEnable || controls.ramWrite) required.add('ctrl-decoder-ram')
  if (controls.instructionClock || controls.operandClock) required.add('ctrl-decoder-latches')
  if (controls.registerClock || controls.accumulatorClock || controls.accumulatorEnable || controls.hlEnable) {
    required.add('ctrl-decoder-registers')
  }
  if (controls.aluClock || controls.aluEnable) required.add('ctrl-decoder-alu')
  if (controls.halt) required.add('ctrl-decoder-halt')

  if (trace.addressBus?.source === 'PC') {
    addRequired(required, 'addr-pc-bus', 'addr-bus-ram')
  } else if (trace.addressBus?.source === 'INCREMENTER') {
    addRequired(required, 'addr-bus-inc', 'addr-inc-bus', 'addr-bus-pc')
  } else if (trace.addressBus?.source === 'HL') {
    addRequired(required, 'addr-hl-bus', 'addr-bus-ram')
  }

  if (trace.dataBus?.source === 'RAM') {
    required.add('data-ram-bus')
    if (trace.writeTarget === 'INSTRUCTION REGISTER') required.add('data-bus-opcode')
    else if (trace.writeTarget === 'OPERAND LATCH') required.add('data-bus-operand')
    else if (trace.writeTarget?.startsWith('REGISTER ')) required.add('data-bus-registers')
  } else if (trace.dataBus?.source === 'OPERAND LATCH') {
    addRequired(required, 'data-operand-bus')
    if (trace.writeTarget?.startsWith('ALU')) required.add('data-bus-alu')
    else required.add('data-bus-registers')
  } else if (trace.dataBus?.source === 'ALU') {
    addRequired(required, 'data-alu-bus', 'data-bus-registers')
  } else if (trace.dataBus?.source === 'ACC') {
    addRequired(required, 'data-acc-bus', 'data-bus-ram')
  }

  return [...required]
}

export function stepAssembledCpu(assembly: CpuAssemblyState, cpuState: CpuState): AssembledCpuStepResult {
  const validation = validateAssemblyStage(assembly, 'test')
  if (validation.missingModules.length) {
    return { cpuState, trace: null, success: false, missingConnectionIds: [], error: validation.message }
  }
  const predicted = stepCpu(cpuState)
  const required = requiredConnectionsForTrace(predicted.trace)
  const missingConnectionIds = required.filter((id) => !assembly.connections.includes(id))
  if (missingConnectionIds.length) {
    const first = connectionById.get(missingConnectionIds[0]!)
    return {
      cpuState,
      trace: predicted.trace,
      success: false,
      missingConnectionIds,
      error: `微操作被截断：缺少 ${first?.label ?? missingConnectionIds[0]}。CPU 状态没有改变。`,
    }
  }
  return { cpuState: predicted.state, trace: predicted.trace, success: true, missingConnectionIds: [], error: null }
}

export function assemblyWithAllModules(): CpuAssemblyState {
  const state = createCpuAssembly()
  return CPU_MODULES.reduce((current, module) => placeCpuModule(current, module.id, module.slotId).state, state)
}

export function completeCpuAssembly(): CpuAssemblyState {
  return {
    stage: 'test',
    placements: Object.fromEntries(CPU_MODULES.map((module) => [module.id, module.slotId])) as Partial<Record<CpuModuleId, string>>,
    connections: CPU_CONNECTIONS.map((connection) => connection.id),
  }
}

export function connectionConfig(id: string): CpuConnectionConfig | undefined {
  return connectionById.get(id)
}
