<script setup lang="ts">
import { computed, ref } from 'vue'
import { decimalToBits } from '../../lib/binary'
import { formatHexByte } from '../../lib/memoryArray'
import {
  REGISTER_NAMES,
  clockRegisterFromBus,
  createRegisterArray,
  resolveTriStateBus,
  type RegisterName,
} from '../../lib/registerBus'
import BusBitRail from './BusBitRail.vue'

type SourceName = 'DATA' | RegisterName

const initialRegisters = { A: 0x05, B: 0x2a, C: 0x55, D: 0x00, E: 0xff, H: 0x12, L: 0x34 }
const registers = ref(createRegisterArray(initialRegisters))
const externalData = ref(0x2a)
const source = ref<SourceName>('DATA')
const destination = ref<RegisterName>('B')
const outputEnabled = ref(true)
const statusMessage = ref('DATA IN 正在驱动总线；选择目标寄存器，再给它一个时钟沿。')
const writeCount = ref(0)
const lastWritten = ref<RegisterName | null>(null)

const sourceValue = computed(() => source.value === 'DATA'
  ? externalData.value
  : registers.value[source.value])

const bus = computed(() => resolveTriStateBus([
  { source: source.value === 'DATA' ? 'DATA IN' : `REGISTER ${source.value}`, value: sourceValue.value, enabled: outputEnabled.value },
]))

const busValueLabel = computed(() => bus.value.status === 'valid'
  ? `${bus.value.bits.slice(0, 4).join('')} ${bus.value.bits.slice(4).join('')} / 0x${formatHexByte(bus.value.value!)}`
  : 'ZZZZ ZZZZ / FLOATING')

const enableName = computed(() => {
  if (source.value === 'A') return 'ACC ENABLE'
  if (source.value === 'DATA') return 'DATA IN ENABLE'
  return 'RA ENABLE'
})

const clockName = computed(() => destination.value === 'A' ? 'ACC CLOCK' : 'RA CLOCK')

function normalizeData(event: Event) {
  const input = event.target as HTMLInputElement
  externalData.value = Math.min(255, Math.max(0, Math.trunc(Number(input.value) || 0)))
  input.value = String(externalData.value)
  statusMessage.value = `DATA IN 已准备为 0x${formatHexByte(externalData.value)}；寄存器尚未改变。`
}

function selectSource(name: SourceName) {
  source.value = name
  outputEnabled.value = true
  statusMessage.value = `${name === 'DATA' ? 'DATA IN' : `寄存器 ${name}`} 已连接到总线；尚未产生写入时钟。`
}

function selectDestination(name: RegisterName) {
  destination.value = name
  statusMessage.value = `${name} 已被选作接收方；只有按下 ${name === 'A' ? 'ACC CLOCK' : 'RA CLOCK'} 才会保存总线值。`
}

function clockDestination() {
  const result = clockRegisterFromBus(registers.value, destination.value, bus.value)
  registers.value = result.registers
  if (!result.written) {
    statusMessage.value = result.error!
    return
  }
  lastWritten.value = destination.value
  writeCount.value += 1
  statusMessage.value = `${clockName.value} 上升沿：${destination.value} 保存了总线上的 0x${formatHexByte(bus.value.value!)}；其他寄存器保持原值。`
}

function prepareCopy() {
  source.value = 'B'
  destination.value = 'D'
  outputEnabled.value = true
  statusMessage.value = '已完成第 1、2 步：B 驱动总线，D 等待接收。现在按 RA CLOCK 才会真正复制。'
}

function reset() {
  registers.value = createRegisterArray(initialRegisters)
  externalData.value = 0x2a
  source.value = 'DATA'
  destination.value = 'B'
  outputEnabled.value = true
  writeCount.value = 0
  lastWritten.value = null
  statusMessage.value = '已恢复初始状态。DATA IN 正在驱动总线，B 等待接收。'
}
</script>

<template>
  <div class="register-array-lab" data-testid="register-array-lab">
    <div class="control-theory">
      <article><span>1 · WHO SPEAKS?</span><strong>OUTPUT SELECT + ENABLE</strong><p>选一个来源，把它接到八根公共线路。</p></article>
      <i aria-hidden="true">→</i>
      <article><span>2 · WHO LISTENS?</span><strong>INPUT SELECT</strong><p>选一个目标，但此时还没有改变内容。</p></article>
      <i aria-hidden="true">→</i>
      <article><span>3 · WHEN SAVE?</span><strong>RA / ACC CLOCK</strong><p>只在时钟沿，把总线字节保存下来。</p></article>
    </div>

    <div class="io-panel">
      <label><span>EXTERNAL DATA IN</span><input type="number" min="0" max="255" :value="externalData" data-testid="register-data-input" @change="normalizeData"><strong>0x{{ formatHexByte(externalData) }}</strong></label>
      <div class="selector-block">
        <span>OUTPUT SELECT / 谁说话</span>
        <div><button v-for="name in ['DATA', ...REGISTER_NAMES] as SourceName[]" :key="name" type="button" :class="{ active:source===name }" :aria-pressed="source===name" :data-testid="`register-source-${name}`" @click="selectSource(name)">{{ name }}</button></div>
      </div>
      <button type="button" class="enable-button" :class="{ active:outputEnabled }" :aria-pressed="outputEnabled" data-testid="register-output-enable" @click="outputEnabled=!outputEnabled"><span>{{ enableName }}</span><strong>{{ outputEnabled ? '1 · CONNECTED' : '0 · Z STATE' }}</strong></button>
    </div>

    <BusBitRail :bits="bus.bits" label="SHARED 8-BIT DATA BUS" :status="bus.status" :value-label="busValueLabel" />

    <div class="register-board">
      <article
        v-for="name in REGISTER_NAMES"
        :key="name"
        :class="{ source:source===name && outputEnabled, destination:destination===name, written:lastWritten===name }"
        :data-testid="`register-card-${name}`"
      >
        <header><div><span>REGISTER</span><strong>{{ name }}</strong></div><b>{{ name === 'A' ? 'ACCUMULATOR' : name === 'H' ? 'HIGH BYTE' : name === 'L' ? 'LOW BYTE' : 'GENERAL' }}</b></header>
        <div class="register-bits"><i v-for="(bit,index) in decimalToBits(registers[name],8)" :key="index" :class="{ on:bit===1 }"><b>{{ bit }}</b></i></div>
        <footer><strong>0x{{ formatHexByte(registers[name]) }}</strong><span>{{ registers[name] }}<sub>10</sub></span></footer>
        <small v-if="source===name && outputEnabled">OUTPUT → BUS</small><small v-else-if="destination===name">WAITING FOR CLOCK</small><small v-else>STORED / HOLD</small>
      </article>
    </div>

    <div class="destination-panel">
      <div class="selector-block"><span>INPUT SELECT / 谁接收</span><div><button v-for="name in REGISTER_NAMES" :key="name" type="button" :class="{ active:destination===name }" :aria-pressed="destination===name" :data-testid="`register-destination-${name}`" @click="selectDestination(name)">{{ name }}</button></div></div>
      <button type="button" class="clock-button" data-testid="register-clock" :disabled="bus.status!=='valid'" @click="clockDestination"><span>{{ clockName }}</span><strong>↑ 保存到 {{ destination }}</strong><small>{{ bus.status === 'valid' ? `将写入 0x${formatHexByte(bus.value!)}` : '总线无有效字节' }}</small></button>
      <button type="button" class="prepare-button" data-testid="prepare-b-to-d" @click="prepareCopy"><span>GUIDED COPY</span><strong>准备 B → D</strong><small>仍需手动按 RA CLOCK</small></button>
      <button type="button" class="reset-button" @click="reset">RESET</button>
    </div>

    <div class="status-strip" aria-live="polite" data-testid="register-status"><span>CONTROL LOG</span><strong>{{ statusMessage }}</strong><em>{{ writeCount }} CLOCK EDGES</em></div>

    <div class="acc-tap">
      <div><span>REGISTER A</span><strong>0x{{ formatHexByte(registers.A) }}</strong></div><i aria-hidden="true" /><article><span>ALU INPUT A</span><strong>始终可以读到累加器</strong><p>ACC ENABLE 只控制 A 是否驱动公共数据总线；它不会切断 ALU 内部读取 A 的专用连接。</p></article>
    </div>
  </div>
</template>

<style scoped>
.register-array-lab{display:grid;gap:13px}.control-theory{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:center;gap:9px}.control-theory article{min-height:99px;padding:13px;border:1px solid #344139;background:#0c120e}.control-theory span,.io-panel label span,.selector-block>span,.enable-button span,.destination-panel button span,.status-strip span,.acc-tap span{color:#647168;font:700 8px/1 var(--font-mono);letter-spacing:.1em}.control-theory strong{display:block;margin-top:9px;color:#d2c9ae;font:800 10px/1.2 var(--font-mono)}.control-theory p{margin-top:8px;color:#6f7c72;font:600 9px/1.45 var(--font-cn)}.control-theory>i{color:#c28d3f;font:800 13px/1 var(--font-mono);font-style:normal}.io-panel{display:grid;grid-template-columns:minmax(190px,.7fr) 1.5fr minmax(150px,.6fr);gap:9px;padding:12px;border:1px solid #354239;background:#090d0b}.io-panel label{display:grid;grid-template-columns:1fr auto;align-items:center;gap:7px;padding:10px;border:1px solid #354239;background:#0d130e}.io-panel label span{grid-column:1/-1}.io-panel input{width:95px;padding:8px;color:#e4bd72;border:1px solid #465349;background:#070b09;font:800 11px/1 var(--font-mono)}.io-panel label strong{color:#dba34a;font:800 12px/1 var(--font-mono)}.selector-block{display:grid;gap:8px;padding:10px;border:1px solid #354239;background:#0d130e}.selector-block>div{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.selector-block button{min-height:31px;color:#718078;border:1px solid #3a473f;background:#090e0b;font:800 8px/1 var(--font-mono)}.selector-block button.active{color:#211609;border-color:#d3a04a;background:#c9913d}.enable-button,.destination-panel>button{display:grid;gap:8px;padding:10px;color:#76837a;border:1px solid #3b483f;background:#0e140f;text-align:left}.enable-button strong,.destination-panel>button strong{font:800 10px/1 var(--font-mono)}.enable-button.active{color:#241709;border-color:#d2a048;background:#c7903d}.register-board{display:grid;grid-template-columns:repeat(7,minmax(110px,1fr));gap:8px;overflow-x:auto;padding:12px;border:1px solid #354239;background:#070b09}.register-board article{min-width:110px;display:grid;gap:10px;padding:10px;color:#6f7d73;border:1px solid #3a473e;background:#0e140f}.register-board article.source{border-color:#d19a43;box-shadow:inset 0 3px #d19a43}.register-board article.destination{outline:1px dashed #779572;outline-offset:-5px}.register-board article.written{background:#141c13}.register-board header,.register-board footer{display:flex;align-items:center;justify-content:space-between;gap:7px}.register-board header div{display:flex;align-items:center;gap:6px}.register-board header span{font:700 6px/1 var(--font-mono)}.register-board header strong{color:#dfad55;font:900 18px/1 var(--font-mono)}.register-board header>b{font:700 6px/1 var(--font-mono)}.register-bits{display:grid;grid-template-columns:repeat(8,1fr);gap:2px}.register-bits i{height:35px;display:grid;place-items:center;color:#59665e;border:1px solid #303c34;background:#111812;font-style:normal}.register-bits i.on{color:#211609;border-color:#be8739;background:#d19a44}.register-bits b{font:800 6px/1 var(--font-mono)}.register-board footer strong{color:#d9a249;font:800 11px/1 var(--font-mono)}.register-board footer span{font:700 8px/1 var(--font-mono)}.register-board article>small{min-height:18px;padding-top:7px;border-top:1px solid #303c34;font:700 6px/1 var(--font-mono);letter-spacing:.08em}.source>small{color:#e1aa4d}.destination-panel{display:grid;grid-template-columns:1.7fr 1fr 1fr auto;gap:9px}.destination-panel .selector-block>div{grid-template-columns:repeat(7,1fr)}.clock-button{color:#221609!important;border-color:#d8a34a!important;background:#c38c39!important}.clock-button:disabled{color:#58635b!important;border-color:#354138!important;background:#111611!important}.clock-button small,.prepare-button small{font:600 8px/1.3 var(--font-cn)}.prepare-button{border-color:#596f59!important}.reset-button{justify-content:center!important;color:#936f67!important;border-style:dashed!important}.status-strip{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;padding:12px;color:#77857b;border:1px solid #344139;background:#0d130e}.status-strip strong{font:600 10px/1.5 var(--font-cn)}.status-strip em{color:#d1a151;font:800 8px/1 var(--font-mono);font-style:normal}.acc-tap{display:grid;grid-template-columns:auto minmax(80px,1fr) 2fr;align-items:center;gap:10px;padding:12px;border:1px solid #38453c;background:#0a0f0c}.acc-tap>div{display:grid;gap:7px;padding:10px;border:1px solid #705834}.acc-tap>div strong{color:#e0aa4e;font:900 14px/1 var(--font-mono)}.acc-tap>i{height:3px;background:repeating-linear-gradient(90deg,#6f8d68 0 8px,transparent 8px 12px)}.acc-tap article strong{display:block;margin-top:7px;color:#c8c4ad;font:700 11px/1 var(--font-cn)}.acc-tap p{margin-top:6px;color:#68756c;font:600 9px/1.5 var(--font-cn)}@media(max-width:900px){.io-panel,.destination-panel{grid-template-columns:1fr 1fr}.io-panel .selector-block,.destination-panel .selector-block,.status-strip{grid-column:1/-1}.acc-tap{grid-template-columns:auto 1fr}.acc-tap article{grid-column:1/-1}}@media(max-width:680px){.control-theory{grid-template-columns:1fr}.control-theory>i{transform:rotate(90deg);text-align:center}.io-panel,.destination-panel{grid-template-columns:1fr}.selector-block>div,.destination-panel .selector-block>div{grid-template-columns:repeat(4,1fr)}.status-strip{grid-template-columns:1fr}.acc-tap{grid-template-columns:1fr}.acc-tap>i{height:28px;width:3px;margin:auto}}
</style>
