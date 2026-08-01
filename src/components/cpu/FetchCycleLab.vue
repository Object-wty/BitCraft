<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BusBit, BusStatus } from '../../lib/registerBus'
import BusBitRail from '../registerBus/BusBitRail.vue'

interface FetchStep {
  title: string
  control: string
  why: string
  speaker: string
  listener: string
}

const steps: FetchStep[] = [
  { title: 'PC 报出地址 0000', control: 'PC ENABLE', why: 'CPU 必须先告诉 RAM 要读取哪个位置。', speaker: 'PC → ADDRESS BUS', listener: 'RAM ADDRESS' },
  { title: 'RAM 读出操作码 C6', control: 'RAM DATA OUT ENABLE', why: '地址只负责选中存储格，真正的指令字节通过数据总线传送。', speaker: 'RAM → DATA BUS', listener: 'INSTRUCTION INPUT' },
  { title: 'IR 保存操作码', control: 'IR CLOCK ↑', why: '总线不会保存数据，指令锁存器必须在时钟沿记住 C6。', speaker: 'DATA BUS', listener: 'IR ← C6' },
  { title: '递增器准备下一地址', control: 'INCREMENT ENABLE', why: 'C6 后面的立即数位于下一个地址 0001。', speaker: 'PC + 1 → ADDRESS BUS', listener: 'PC INPUT' },
  { title: 'PC 保存 0001', control: 'PC CLOCK ↑', why: '只有时钟沿到来后，PC 才真正从 0000 变为 0001。', speaker: 'ADDRESS BUS', listener: 'PC ← 0001' },
]

const stepIndex = ref(-1)
const current = computed(() => stepIndex.value >= 0 ? steps[stepIndex.value]! : null)
const pc = computed(() => stepIndex.value >= 4 ? 1 : 0)
const instructionRegister = computed(() => stepIndex.value >= 2 ? 0xc6 : null)
const addressValue = computed(() => {
  if (stepIndex.value < 0) return null
  if (stepIndex.value >= 3) return 1
  return 0
})
const dataValue = computed(() => stepIndex.value >= 1 && stepIndex.value <= 2 ? 0xc6 : null)
const addressSource = computed(() => stepIndex.value >= 3 ? 'INCREMENTER' : 'PC')

function bits(value: number | null, width: number): BusBit[] {
  if (value === null) return Array<BusBit>(width).fill('Z')
  return Array.from({ length: width }, (_, index): BusBit => value & 2 ** (width-index-1) ? 1 : 0)
}

function status(value: number | null): BusStatus {
  return value === null ? 'floating' : 'valid'
}

function next() {
  if (stepIndex.value < steps.length - 1) stepIndex.value += 1
}

function previous() {
  if (stepIndex.value >= 0) stepIndex.value -= 1
}
</script>

<template>
  <div class="fetch-lab" data-testid="fetch-cycle-lab">
    <div class="fetch-stage">
      <article class="memory-box" :class="{ active:stepIndex===1 }"><header><span>RAM 0000</span><strong>C6</strong></header><div><b>1100 0110</b><small>ADI OPCODE</small></div></article>
      <div class="cpu-left"><article :class="{ active:stepIndex===0 || stepIndex===4 }"><span>PROGRAM COUNTER</span><strong data-testid="fetch-pc">{{ pc.toString(16).toUpperCase().padStart(4,'0') }}</strong><small>下一字节地址</small></article><article :class="{ active:stepIndex===3 }"><span>16-BIT INCREMENTER</span><strong>0000 + 1 = 0001</strong><small>只准备，不自动保存</small></article></div>
      <div class="cpu-right"><article :class="{ active:stepIndex===2 }"><span>INSTRUCTION REGISTER</span><strong data-testid="fetch-ir">{{ instructionRegister === null ? '--' : 'C6' }}</strong><small>{{ instructionRegister === null ? '等待 IR CLOCK' : 'ADI 已稳定锁存' }}</small></article><article><span>INSTRUCTION DECODER</span><strong>{{ instructionRegister === null ? 'NO INPUT' : 'C6 → ADI' }}</strong><small>下一节展开控制矩阵</small></article></div>
    </div>

    <BusBitRail :bits="bits(addressValue,16)" label="16-BIT ADDRESS BUS" :status="addressValue===null ? status(addressValue) : 'address'" :value-label="addressValue===null ? 'ZZZZ / FLOATING' : `${addressSource} → ${addressValue.toString(16).toUpperCase().padStart(4,'0')}`" />
    <BusBitRail :bits="bits(dataValue,8)" label="8-BIT DATA BUS" :status="status(dataValue)" :value-label="dataValue===null ? 'ZZZZ ZZZZ / FLOATING' : 'RAM → C6'" />

    <div class="step-console">
      <ol><li v-for="(step,index) in steps" :key="step.control" :class="{ done:index<stepIndex, active:index===stepIndex }"><b>{{ index+1 }}</b><div><span>{{ step.control }}</span><strong>{{ step.title }}</strong></div></li></ol>
      <aside aria-live="polite"><template v-if="current"><span>MICRO-OP {{ stepIndex+1 }} / 5</span><strong>{{ current.why }}</strong><div><b>{{ current.speaker }}</b><i>→</i><b>{{ current.listener }}</b></div></template><template v-else><span>READY</span><strong>按“下一微操作”，从 PC 报出地址开始。没有时钟沿之前，任何寄存器都不会改变。</strong></template></aside>
    </div>

    <div class="fetch-controls"><button type="button" :disabled="stepIndex<0" @click="previous">← 上一步</button><button type="button" class="next" data-testid="fetch-next" :disabled="stepIndex===steps.length-1" @click="next">{{ stepIndex<0 ? '开始第一次取指' : '下一微操作 →' }}</button><button type="button" @click="stepIndex=-1">RESET</button></div>
  </div>
</template>

<style scoped>
.fetch-lab{display:grid;gap:12px}.fetch-stage{display:grid;grid-template-columns:.8fr 1fr 1fr;gap:10px;padding:13px;border:1px solid #38453d;background:#080d0a}.memory-box,.cpu-left article,.cpu-right article{display:grid;place-items:center;align-content:center;gap:8px;min-height:105px;color:#69766e;border:2px solid #3b483f;background:#0e140f;text-align:center}.memory-box header{display:flex;align-items:center;gap:10px}.memory-box span,.cpu-left span,.cpu-right span,.step-console span{color:#65736a;font:800 7px/1 var(--font-mono);letter-spacing:.1em}.memory-box header strong{color:#dfa84d;font:900 22px/1 var(--font-mono)}.memory-box div{display:grid;gap:6px}.memory-box b,.cpu-left strong,.cpu-right strong{color:#c9c6b1;font:800 11px/1.2 var(--font-mono)}.memory-box small,.cpu-left small,.cpu-right small{font:700 7px/1.3 var(--font-cn)}.cpu-left,.cpu-right{display:grid;gap:8px}.fetch-stage article.active{color:#d9a44b;border-color:#9c7339;background:#18150d;box-shadow:inset 0 3px #d49d43}.step-console{display:grid;grid-template-columns:1.1fr .9fr;gap:10px}.step-console ol{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;list-style:none}.step-console li{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:7px;padding:9px;color:#647168;border:1px solid #344139;background:#0b100d}.step-console li>b{display:grid;place-items:center;width:23px;height:23px;border:1px solid #46534a;font:800 8px/1 var(--font-mono)}.step-console li>div{display:grid;gap:6px}.step-console li span{font-size:6px}.step-console li strong{font:700 8px/1.35 var(--font-cn)}.step-console li.done{color:#91aa8b;border-color:#52684f}.step-console li.active{color:#dbab55;border-color:#906b37;background:#17140d}.step-console aside{display:grid;align-content:center;gap:11px;padding:13px;color:#78867c;border:1px solid #3b483f;background:#0d130e}.step-console aside>strong{font:600 10px/1.6 var(--font-cn)}.step-console aside>div{display:flex;align-items:center;justify-content:center;gap:8px}.step-console aside b{padding:7px;color:#c5c8b5;border:1px solid #526055;font:800 7px/1 var(--font-mono)}.step-console aside i{color:#d7a34b;font-style:normal}.fetch-controls{display:grid;grid-template-columns:1fr 2fr 1fr;gap:7px}.fetch-controls button{min-height:48px;color:#76837a;border:1px solid #3a473e;background:#0d130e;font:800 9px/1 var(--font-cn)}.fetch-controls button.next{color:#211608;border-color:#d7a249;background:#c68e3a}.fetch-controls button:disabled{color:#505b53;border-color:#303a33;background:#101511}@media(max-width:900px){.fetch-stage{grid-template-columns:1fr 1fr}.memory-box{grid-column:1/-1}.step-console{grid-template-columns:1fr}.step-console ol{grid-template-columns:1fr}}@media(max-width:600px){.fetch-stage,.fetch-controls{grid-template-columns:1fr}.memory-box{grid-column:auto}}
</style>
