<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  createCpu,
  decodeInstruction,
  formatHexByte,
  formatHexWord,
  resetCpu,
  stepCpu,
  type CpuBusSnapshot,
  type CpuTrace,
} from '../../lib/cpu'
import type { BusBit, BusStatus } from '../../lib/registerBus'
import BusBitRail from '../registerBus/BusBitRail.vue'

type CpuSpeed = 'slow' | 'standard' | 'fast'
const speedDurations: Record<CpuSpeed, number> = { slow: 850, standard: 460, fast: 180 }
const speeds: CpuSpeed[] = ['slow', 'standard', 'fast']

const machine = ref(createCpu())
const traces = ref<CpuTrace[]>([])
const running = ref(false)
const speed = ref<CpuSpeed>('standard')
const status = ref('5000 + 2500 程序已装入。按 CLOCK 单步，观察每一拍只有一条合法数据路径。')
let timer: ReturnType<typeof setInterval> | undefined

const lastTrace = computed(() => traces.value.at(-1) ?? null)
const instruction = computed(() => machine.value.instructionRegister === null
  ? null
  : decodeInstruction(machine.value.instructionRegister))
const activeSignals = computed(() => lastTrace.value
  ? Object.entries(lastTrace.value.controls).filter(([,value]) => value === 1).map(([name]) => controlLabel(name))
  : [])
const visibleMemory = computed(() => Array.from({ length: 0x12 }, (_, address) => ({
  address,
  value: machine.value.memory[address]!,
  label: memoryLabel(address),
})))
const selectedMemoryAddress = computed(() => {
  const bus = lastTrace.value?.addressBus
  return bus && (bus.source === 'PC' || bus.source === 'HL') ? bus.value : machine.value.pc
})
const resultWord = computed(() => machine.value.memory[0x11]! * 0x100 + machine.value.memory[0x10]!)

function memoryLabel(address: number): string {
  const labels: Record<number,string> = {
    0x00: 'MVI A,88', 0x01: 'DATA 88', 0x02: 'ADI C4', 0x03: 'DATA C4',
    0x04: 'STA 0010', 0x05: 'ADDR LOW', 0x06: 'ADDR HIGH', 0x07: 'MVI A,13',
    0x08: 'DATA 13', 0x09: 'ACI 09', 0x0a: 'DATA 09', 0x0b: 'STA 0011',
    0x0c: 'ADDR LOW', 0x0d: 'ADDR HIGH', 0x0e: 'HLT', 0x0f: 'UNUSED',
    0x10: 'RESULT LOW', 0x11: 'RESULT HIGH',
  }
  return labels[address] ?? 'BYTE'
}

function controlLabel(name: string): string {
  return name.replace(/([A-Z])/g, ' $1').trim().toUpperCase()
}

function busBits(bus: CpuBusSnapshot | null, width: 8 | 16): BusBit[] {
  if (!bus) return Array<BusBit>(width).fill('Z')
  return Array.from({ length: width }, (_, index): BusBit => bus.value & 2 ** (width-index-1) ? 1 : 0)
}

function busStatus(bus: CpuBusSnapshot | null): BusStatus | 'address' {
  if (!bus) return 'floating'
  return widthFor(bus) === 16 ? 'address' : 'valid'
}

function widthFor(bus: CpuBusSnapshot): 8 | 16 {
  return bus.width
}

function busLabel(bus: CpuBusSnapshot | null): string {
  if (!bus) return 'Z / FLOATING'
  return `${bus.source} → ${bus.width === 16 ? formatHexWord(bus.value) : formatHexByte(bus.value)}`
}

function stop() {
  if (timer) clearInterval(timer)
  timer = undefined
  running.value = false
}

function step() {
  if (machine.value.phase === 'halted' || machine.value.phase === 'fault') {
    stop()
    return
  }
  const result = stepCpu(machine.value)
  machine.value = result.state
  traces.value = [...traces.value, result.trace].slice(-16)
  status.value = result.trace.explanation
  if (result.state.phase === 'halted') {
    status.value = 'HLT 已执行：0010=4C、0011=1D，组合为 1D4C₁₆，也就是 7500。'
    stop()
  }
  if (result.state.phase === 'fault') {
    status.value = `FAULT：${result.trace.explanation}`
    stop()
  }
}

function start() {
  if (machine.value.phase === 'halted' || machine.value.phase === 'fault') replay()
  stop()
  running.value = true
  timer = setInterval(step, speedDurations[speed.value])
}

function toggleRun() {
  if (running.value) stop()
  else start()
}

function setSpeed(next: CpuSpeed) {
  speed.value = next
  if (running.value) start()
}

function resetMachine() {
  stop()
  machine.value = resetCpu(machine.value.memory)
  traces.value = []
  status.value = 'CPU 状态已重置；内存保持不变，包括已经写入的结果。'
}

function replay() {
  stop()
  machine.value = createCpu()
  traces.value = []
  status.value = '默认程序和初始状态已经恢复，可以重新播放。'
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="cpu-machine" data-testid="cpu-machine">
    <header class="machine-header"><div><span>BITCRAFT 8-BIT CPU / 16-BIT ADDRESS</span><strong>RAM + PC + IR + DECODER + REGISTER ARRAY + ALU</strong></div><div><b>{{ machine.clockCount }} MICRO-OPS</b><span :class="{ running, halted:machine.phase==='halted', fault:machine.phase==='fault' }">{{ running ? 'RUNNING' : machine.phase.toUpperCase() }}</span></div></header>

    <div class="machine-grid">
      <section class="memory-window">
        <header><div><span>64 KiB RAM / VISIBLE WINDOW</span><strong>只展开程序与结果附近的 18 个字节</strong></div><b>ADDR {{ formatHexWord(selectedMemoryAddress) }}</b></header>
        <div class="memory-list"><article v-for="cell in visibleMemory" :key="cell.address" :class="{ selected:selectedMemoryAddress===cell.address, written:lastTrace?.memoryWrite?.address===cell.address, result:cell.address===0x10 || cell.address===0x11 }"><span>{{ formatHexWord(cell.address) }}</span><strong>{{ formatHexByte(cell.value) }}</strong><small>{{ cell.label }}</small></article></div>
        <aside><span>PROGRAM RESULT</span><strong data-testid="cpu-result-word">{{ formatHexWord(resultWord) }}</strong><p>{{ machine.memory[0x10]===0x4c && machine.memory[0x11]===0x1d ? '4C LOW + 1D HIGH = 7500₁₀' : '等待 STA 写入 0010 与 0011' }}</p></aside>
      </section>

      <section class="cpu-core">
        <div class="core-modules">
          <article :class="{ active:lastTrace?.addressBus?.source==='PC' || lastTrace?.writeTarget==='PROGRAM COUNTER' }"><span>PROGRAM COUNTER</span><strong data-testid="cpu-pc">{{ formatHexWord(machine.pc) }}</strong><small>下一程序字节</small></article>
          <article :class="{ active:lastTrace?.writeTarget?.includes('INSTRUCTION') }"><span>INSTRUCTION REGISTER</span><strong>{{ machine.instructionRegister===null ? '--' : formatHexByte(machine.instructionRegister) }}</strong><small>{{ instruction?.mnemonic ?? '等待取指' }}</small></article>
          <article :class="{ active:lastTrace?.writeTarget==='OPERAND LATCH' }"><span>OPERAND LATCH</span><strong>{{ machine.operandLatch===null ? '--' : formatHexByte(machine.operandLatch) }}</strong><small>{{ machine.operandBytes.map(formatHexByte).join(' ') || 'EMPTY' }}</small></article>
          <article class="decoder" :class="{ active:lastTrace?.writeTarget==='CONTROL UNIT' }"><span>INSTRUCTION DECODER</span><strong>{{ machine.phase.toUpperCase() }}</strong><small>{{ lastTrace?.action ?? 'READY' }}</small></article>
          <article :class="{ active:lastTrace?.controls.accumulatorClock===1 || lastTrace?.controls.accumulatorEnable===1 }"><span>ACCUMULATOR A</span><strong data-testid="cpu-acc">{{ formatHexByte(machine.registers.A) }}</strong><small>十进制 {{ machine.registers.A }}</small></article>
          <article :class="{ active:lastTrace?.controls.aluClock===1 || lastTrace?.controls.aluEnable===1 }"><span>ALU LATCH</span><strong>{{ machine.aluLatch===null ? '--' : formatHexByte(machine.aluLatch) }}</strong><small>ADD / ADC</small></article>
          <article :class="{ active:lastTrace?.controls.hlEnable===1 || lastTrace?.controls.registerClock===1 }"><span>H : L ADDRESS</span><strong>{{ formatHexByte(machine.registers.H) }} : {{ formatHexByte(machine.registers.L) }}</strong><small>HL={{ formatHexWord(machine.registers.H*256+machine.registers.L) }}</small></article>
          <article class="flags" :class="{ active:machine.flags.carry===1 }"><span>FLAGS</span><strong>CY {{ machine.flags.carry }} · Z {{ machine.flags.zero }} · S {{ machine.flags.sign }}</strong><small>条件状态</small></article>
        </div>

        <BusBitRail :bits="busBits(lastTrace?.addressBus ?? null,16)" label="16-BIT ADDRESS BUS" :status="busStatus(lastTrace?.addressBus ?? null)" :value-label="busLabel(lastTrace?.addressBus ?? null)" />
        <BusBitRail :bits="busBits(lastTrace?.dataBus ?? null,8)" label="8-BIT DATA BUS" :status="busStatus(lastTrace?.dataBus ?? null)" :value-label="busLabel(lastTrace?.dataBus ?? null)" />

        <div class="control-word"><header><span>ACTIVE CONTROL WORD</span><strong>{{ lastTrace?.action ?? '等待第一个 CLOCK' }}</strong></header><div><b v-for="signal in activeSignals" :key="signal">{{ signal }}</b><p v-if="!activeSignals.length">当前没有控制线为 1</p></div></div>
      </section>
    </div>

    <div class="machine-controls">
      <button type="button" class="clock" data-testid="cpu-step" :disabled="running || machine.phase==='halted' || machine.phase==='fault'" @click="step"><span>CLOCK ↑</span><strong>执行一个微操作</strong><small>{{ machine.phase.toUpperCase() }}</small></button>
      <button type="button" :class="{ active:running }" data-testid="cpu-run" @click="toggleRun"><span>AUTO RUN</span><strong>{{ running ? '暂停 CPU' : '自动运行' }}</strong><small>{{ running ? '在下一拍前停止' : '直到 HLT 或 FAULT' }}</small></button>
      <button type="button" data-testid="cpu-replay" @click="replay"><span>REPLAY</span><strong>恢复并重播</strong><small>重新装入默认程序</small></button>
      <button type="button" class="reset" data-testid="cpu-reset" @click="resetMachine"><span>RESET CPU</span><strong>只重置内部状态</strong><small>保留当前 RAM</small></button>
      <div class="speed-controls"><button v-for="item in speeds" :key="item" type="button" :class="{ active:speed===item }" :data-testid="`cpu-speed-${item}`" @click="setSpeed(item)">{{ {slow:'慢速',standard:'标准',fast:'快速'}[item] }}</button></div>
    </div>

    <aside class="machine-status" :class="machine.phase" aria-live="polite" data-testid="cpu-status"><strong>{{ machine.phase==='halted' ? 'HALTED' : machine.phase==='fault' ? 'FAULT' : 'WHY THIS STEP' }}</strong><span>{{ status }}</span></aside>

    <div class="trace-log"><header><span>LAST 16 MICRO-OPERATIONS</span><strong>每行都记录总线来源、保存目标和控制器的理由</strong></header><div><div class="trace-head"><span>#</span><span>PHASE</span><span>ACTION</span><span>PC</span><span>ADDRESS BUS</span><span>DATA BUS</span><span>WRITE TARGET</span></div><article v-for="trace in traces" :key="trace.clock"><b>{{ trace.clock }}</b><span>{{ trace.phase }}</span><strong>{{ trace.action }}</strong><span>{{ formatHexWord(trace.pcBefore) }}→{{ formatHexWord(trace.pcAfter) }}</span><span>{{ trace.addressBus ? `${trace.addressBus.source}:${formatHexWord(trace.addressBus.value)}` : 'Z' }}</span><span>{{ trace.dataBus ? `${trace.dataBus.source}:${formatHexByte(trace.dataBus.value)}` : 'Z' }}</span><small>{{ trace.writeTarget ?? '—' }}</small></article><p v-if="!traces.length">还没有微操作。</p></div></div>
  </div>
</template>

<style scoped>
.cpu-machine{border:1px solid #3b493f;background:#080d0a;box-shadow:5px 5px 0 #050705}.machine-header{min-height:62px;display:flex;align-items:center;justify-content:space-between;gap:15px;padding:0 15px;border-bottom:1px solid #344139;background:#101611}.machine-header>div:first-child{display:grid;gap:7px}.machine-header span,.memory-window header span,.memory-window aside span,.core-modules span,.control-word span,.machine-controls span,.trace-log header span{color:#617067;font:800 7px/1 var(--font-mono);letter-spacing:.1em}.machine-header strong{color:#c6c5b2;font:700 10px/1.2 var(--font-cn)}.machine-header>div:last-child{display:flex;align-items:center;gap:7px}.machine-header b,.machine-header>div:last-child>span{padding:7px;color:#d5a149;border:1px solid #765a34;background:#18150d;font:800 7px/1 var(--font-mono)}.machine-header .running{color:#a5c39d!important;border-color:#60795b!important}.machine-header .halted{color:#a9c9a3!important;border-color:#6c8867!important}.machine-header .fault{color:#df9a87!important;border-color:#8f5143!important}.machine-grid{display:grid;grid-template-columns:minmax(310px,.7fr) minmax(0,1.3fr);gap:12px;padding:13px}.memory-window,.cpu-core{min-width:0;border:1px solid #354239;background:#0b100d}.memory-window>header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px;border-bottom:1px solid #303c34}.memory-window header>div{display:grid;gap:6px}.memory-window header strong{color:#afb6a7;font:700 8px/1.3 var(--font-cn)}.memory-window header>b{padding:6px;color:#d5a149;border:1px solid #6f5733;font:800 7px/1 var(--font-mono)}.memory-list{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:9px}.memory-list article{display:grid;grid-template-columns:auto auto;gap:5px 8px;padding:7px;color:#657269;border:1px solid #323f36;background:#090e0b}.memory-list span{font:800 6px/1 var(--font-mono)}.memory-list strong{color:#bbbda9;font:900 10px/1 var(--font-mono)}.memory-list small{grid-column:1/-1;font:700 6px/1 var(--font-mono)}.memory-list article.selected{color:#d7a44c;border-color:#936d38;background:#18150d}.memory-list article.selected strong{color:#e6b45c}.memory-list article.written{outline:2px solid #7f9d78;outline-offset:1px}.memory-list article.result{border-bottom-color:#668064}.memory-window>aside{display:grid;place-items:center;gap:8px;margin:0 9px 9px;padding:13px;border:1px solid #536951;background:#101810;text-align:center}.memory-window aside strong{color:#b2d0ac;font:900 25px/1 var(--font-mono)}.memory-window aside p{color:#7e967b;font:700 8px/1.4 var(--font-cn)}.cpu-core{display:grid;align-content:start;gap:9px;padding:9px}.core-modules{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}.core-modules article{min-height:82px;display:grid;place-items:center;align-content:center;gap:7px;color:#68756d;border:1px solid #344139;background:#0e140f;text-align:center}.core-modules strong{color:#c7c5b1;font:800 12px/1.2 var(--font-mono)}.core-modules small{font:700 6px/1.3 var(--font-cn)}.core-modules article.decoder{border-style:dashed}.core-modules article.flags{border-bottom-color:#7d5e75}.core-modules article.active{color:#d8a64e;border-color:#956f38;background:#18150d;box-shadow:inset 0 3px #d19a42}.control-word{border:1px solid #344139;background:#0c120e}.control-word header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-bottom:1px solid #303c34}.control-word header strong{color:#d5a149;font:800 8px/1 var(--font-mono)}.control-word>div{display:flex;flex-wrap:wrap;gap:5px;padding:9px}.control-word b{padding:6px;color:#b7cdb1;border:1px solid #586e55;font:800 6px/1 var(--font-mono)}.control-word p{color:#5f6c63;font:700 7px/1 var(--font-cn)}.machine-controls{display:grid;grid-template-columns:1.2fr 1.1fr 1fr 1fr .9fr;gap:7px;padding:0 13px 13px}.machine-controls>button{min-height:69px;display:grid;align-content:center;gap:7px;padding:9px;color:#748178;border:1px solid #39463e;background:#0d130e;text-align:left}.machine-controls strong{font:700 9px/1.2 var(--font-cn)}.machine-controls small{font:700 6px/1.2 var(--font-mono)}.machine-controls button.clock{color:#211608;border-color:#d8a34a;background:#c68e3a}.machine-controls button.active{color:#a6c19f;border-color:#60795b;background:#101810}.machine-controls button.reset{color:#a47b70;border-style:dashed;border-color:#704d43;background:#15100e}.machine-controls button:disabled{color:#566159;border-color:#303a33;background:#101511}.speed-controls{display:grid;grid-template-columns:1fr;gap:4px}.speed-controls button{color:#66746a;border:1px solid #344139;background:#0d130e;font:700 7px/1 var(--font-cn)}.speed-controls button.active{color:#211608;border-color:#d6a148;background:#c58e3a}.machine-status{display:flex;gap:10px;margin:0 13px 13px;padding:11px;color:#77857b;border-left:3px solid #708b69;background:#101510;font:600 9px/1.5 var(--font-cn)}.machine-status strong{color:#9db895;font:800 7px/1 var(--font-mono)}.machine-status.halted{border-color:#799773}.machine-status.fault{color:#dda08f;border-color:#9a5748;background:#180e0c}.trace-log{margin:0 13px 13px;border:1px solid #344139;background:#0b100d}.trace-log>header{display:flex;justify-content:space-between;gap:12px;padding:10px;border-bottom:1px solid #303c34}.trace-log header strong{color:#adb4a5;font:700 8px/1.2 var(--font-cn)}.trace-log>div{overflow-x:auto}.trace-head,.trace-log article{min-width:930px;display:grid;grid-template-columns:38px .8fr 1.1fr 1fr 1.2fr 1.1fr 1.3fr;align-items:center;min-height:35px;border-bottom:1px solid #2f3a32;text-align:center}.trace-head span{color:#5e6b62;font:800 6px/1 var(--font-mono)}.trace-log article>*{font:700 7px/1.2 var(--font-mono)}.trace-log article>strong{color:#d2a049}.trace-log article>small{font-size:6px}.trace-log>div>p{padding:12px;color:#606d64;font:600 8px/1.4 var(--font-cn)}@media(max-width:1100px){.machine-grid{grid-template-columns:1fr}.machine-controls{grid-template-columns:repeat(3,1fr)}}@media(max-width:720px){.machine-header{align-items:flex-start;flex-direction:column;padding:13px}.memory-list{grid-template-columns:repeat(2,1fr)}.core-modules{grid-template-columns:repeat(2,1fr)}.machine-controls{grid-template-columns:1fr}.speed-controls{grid-template-columns:repeat(3,1fr);min-height:38px}.machine-status,.trace-log>header{display:grid}}
</style>
