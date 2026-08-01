<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  createCpu,
  formatHexByte,
  formatHexWord,
  stepCpu,
  type CpuBusSnapshot,
  type CpuState,
  type CpuTrace,
} from '../../lib/cpu'
import type { BusBit, BusStatus } from '../../lib/registerBus'
import BusBitRail from '../registerBus/BusBitRail.vue'

const stepLabels = ['取 C6', 'PC→0001', '取 C4', 'PC→0002', 'ALU 计算', '写回 ACC']

function initialMachine(): CpuState {
  const state = createCpu([0xc6, 0xc4, 0x76])
  state.registers.A = 0x88
  return state
}

const machine = ref(initialMachine())
const traces = ref<CpuTrace[]>([])
const selectedIndex = ref(-1)
const complete = computed(() => traces.value.length >= 6)
const selectedTrace = computed(() => {
  if (!traces.value.length) return null
  return traces.value[selectedIndex.value < 0 ? traces.value.length - 1 : selectedIndex.value] ?? null
})
const activeSignals = computed(() => selectedTrace.value
  ? Object.entries(selectedTrace.value.controls).filter(([,value]) => value === 1).map(([name]) => controlLabel(name))
  : [])

function controlLabel(name: string): string {
  return name.replace(/([A-Z])/g, ' $1').trim().toUpperCase()
}

function busBits(bus: CpuBusSnapshot | null, width: 8 | 16): BusBit[] {
  if (!bus) return Array<BusBit>(width).fill('Z')
  return Array.from({ length: width }, (_, index): BusBit => bus.value & 2 ** (width-index-1) ? 1 : 0)
}

function busStatus(bus: CpuBusSnapshot | null): BusStatus | 'address' {
  if (!bus) return 'floating'
  return bus.width === 16 ? 'address' : 'valid'
}

function busLabel(bus: CpuBusSnapshot | null): string {
  if (!bus) return 'Z / FLOATING'
  return `${bus.source} → ${bus.width === 16 ? formatHexWord(bus.value) : formatHexByte(bus.value)}`
}

function nextStep() {
  if (complete.value) return
  const result = stepCpu(machine.value)
  machine.value = result.state
  traces.value = [...traces.value, result.trace]
  selectedIndex.value = traces.value.length - 1
}

function reset() {
  machine.value = initialMachine()
  traces.value = []
  selectedIndex.value = -1
}
</script>

<template>
  <div class="adi-lab" data-testid="adi-walkthrough">
    <div class="adi-equation">
      <article><span>ACC BEFORE</span><strong>88</strong><small>136₁₀</small></article><i>+</i><article><span>IMMEDIATE</span><strong>C4</strong><small>196₁₀</small></article><i>=</i><article class="raw"><span>RAW RESULT</span><strong>14C</strong><small>超过 8 位</small></article><i>→</i><article class="result"><span>ACC / CY</span><strong>{{ formatHexByte(machine.registers.A) }} / {{ machine.flags.carry }}</strong><small>{{ complete ? '已经写回' : '等待六个微操作' }}</small></article>
    </div>

    <div class="adi-machine">
      <article :class="{ active:selectedTrace?.addressBus?.source==='PC' }"><span>PC</span><strong>{{ formatHexWord(machine.pc) }}</strong><small>程序地址</small></article>
      <article :class="{ active:selectedTrace?.writeTarget?.includes('INSTRUCTION') }"><span>IR</span><strong>{{ machine.instructionRegister===null ? '--' : formatHexByte(machine.instructionRegister) }}</strong><small>{{ machine.instructionRegister===0xc6 ? 'ADI d8' : '等待操作码' }}</small></article>
      <article :class="{ active:selectedTrace?.writeTarget==='OPERAND LATCH' }"><span>OPERAND</span><strong>{{ machine.operandLatch===null ? '--' : formatHexByte(machine.operandLatch) }}</strong><small>立即数锁存器</small></article>
      <article :class="{ active:selectedTrace?.controls.aluClock===1 }"><span>ALU LATCH</span><strong>{{ machine.aluLatch===null ? '--' : formatHexByte(machine.aluLatch) }}</strong><small>候选低 8 位</small></article>
      <article :class="{ active:selectedTrace?.controls.accumulatorClock===1 }"><span>ACC</span><strong data-testid="adi-acc">{{ formatHexByte(machine.registers.A) }}</strong><small>过去保存的结果</small></article>
      <article :class="{ active:machine.flags.carry===1 }"><span>FLAGS</span><strong>CY {{ machine.flags.carry }} · Z {{ machine.flags.zero }} · S {{ machine.flags.sign }}</strong><small>ALU CLOCK 更新</small></article>
    </div>

    <BusBitRail :bits="busBits(selectedTrace?.addressBus ?? null,16)" label="ADDRESS BUS" :status="busStatus(selectedTrace?.addressBus ?? null)" :value-label="busLabel(selectedTrace?.addressBus ?? null)" />
    <BusBitRail :bits="busBits(selectedTrace?.dataBus ?? null,8)" label="DATA BUS" :status="busStatus(selectedTrace?.dataBus ?? null)" :value-label="busLabel(selectedTrace?.dataBus ?? null)" />

    <div class="adi-timeline"><button v-for="(label,index) in stepLabels" :key="label" type="button" :disabled="index>=traces.length" :class="{ done:index<traces.length, active:selectedIndex===index }" @click="selectedIndex=index"><b>{{ index+1 }}</b><span>{{ label }}</span><small>{{ traces[index]?.action ?? 'WAITING' }}</small></button></div>

    <div class="trace-explainer" aria-live="polite"><template v-if="selectedTrace"><div><span>MICRO-OP {{ selectedIndex+1 }}</span><strong>{{ selectedTrace.action }}</strong></div><p>{{ selectedTrace.explanation }}</p><footer><b v-for="signal in activeSignals" :key="signal">{{ signal }}</b></footer></template><template v-else><div><span>READY</span><strong>ACC=88，内存中是 C6 C4</strong></div><p>按下一微操作。页面会永久保留六步时间轴，因此可以返回查看某一步的总线和控制信号。</p></template></div>

    <div class="adi-controls"><button type="button" class="next" data-testid="adi-next" :disabled="complete" @click="nextStep">{{ complete ? 'ADI 已完成' : `执行第 ${traces.length+1} 个微操作` }}</button><button type="button" @click="reset">RESET ADI</button></div>
  </div>
</template>

<style scoped>
.adi-lab{display:grid;gap:12px}.adi-equation{display:grid;grid-template-columns:1fr auto 1fr auto 1fr auto 1.2fr;align-items:center;gap:9px}.adi-equation article{min-height:92px;display:grid;place-items:center;align-content:center;gap:8px;color:#6f7c73;border:1px solid #38453d;background:#0c120e;text-align:center}.adi-equation span,.adi-machine span,.trace-explainer span{color:#637168;font:800 7px/1 var(--font-mono);letter-spacing:.1em}.adi-equation strong{color:#c9c6b1;font:900 22px/1 var(--font-mono)}.adi-equation small{font:700 7px/1 var(--font-cn)}.adi-equation>i{color:#d5a249;font:900 15px/1 var(--font-mono);font-style:normal}.adi-equation .raw{border-color:#875043}.adi-equation .raw strong{color:#df9a87}.adi-equation .result{border-color:#698265}.adi-equation .result strong{color:#aed0a8}.adi-machine{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;padding:12px;border:1px solid #38453d;background:#080d0a}.adi-machine article{min-height:83px;display:grid;place-items:center;align-content:center;gap:8px;color:#68756d;border:1px solid #344139;background:#0e140f;text-align:center}.adi-machine strong{color:#c7c5b1;font:800 13px/1.2 var(--font-mono)}.adi-machine small{font:700 6px/1.3 var(--font-cn)}.adi-machine article.active{color:#d9a64d;border-color:#946e38;background:#18150d;box-shadow:inset 0 3px #d09a42}.adi-timeline{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.adi-timeline button{min-height:70px;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px 8px;padding:8px;color:#505d54;border:1px solid #303b33;background:#0b100d;text-align:left}.adi-timeline b{grid-row:1/3;display:grid;place-items:center;width:23px;height:23px;border:1px solid #3b473f;font:800 7px/1 var(--font-mono)}.adi-timeline span{font:700 8px/1.2 var(--font-cn)}.adi-timeline small{font:700 5px/1 var(--font-mono)}.adi-timeline button.done{color:#81947f;border-color:#465745}.adi-timeline button.active{color:#d7a44c;border-color:#8d6937;background:#17140d}.trace-explainer{display:grid;grid-template-columns:auto 1fr;gap:9px 15px;padding:13px;color:#78857c;border-left:3px solid #6f8b69;background:#101510}.trace-explainer>div{display:grid;gap:7px}.trace-explainer>div strong{color:#d4a249;font:800 9px/1.2 var(--font-mono)}.trace-explainer p{font:600 9px/1.6 var(--font-cn)}.trace-explainer footer{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px}.trace-explainer footer b{padding:6px;color:#b6cbb0;border:1px solid #586d55;font:800 6px/1 var(--font-mono)}.adi-controls{display:grid;grid-template-columns:2fr 1fr;gap:7px}.adi-controls button{min-height:48px;color:#8b756b;border:1px dashed #654b42;background:#120e0c;font:800 9px/1 var(--font-cn)}.adi-controls button.next{color:#211608;border-style:solid;border-color:#d7a249;background:#c68e3a}.adi-controls button:disabled{color:#799174;border-color:#50624d;background:#111911}@media(max-width:900px){.adi-equation{grid-template-columns:1fr auto 1fr}.adi-equation article.result{grid-column:1/-1}.adi-machine{grid-template-columns:repeat(3,1fr)}.adi-timeline{grid-template-columns:repeat(3,1fr)}}@media(max-width:580px){.adi-machine,.adi-timeline{grid-template-columns:repeat(2,1fr)}.trace-explainer{grid-template-columns:1fr}.trace-explainer footer{grid-column:1}.adi-controls{grid-template-columns:1fr}}
</style>
