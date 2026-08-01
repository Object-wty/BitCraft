<script setup lang="ts">
import { computed, ref } from 'vue'
import { decimalToBits } from '../../lib/binary'
import { formatHexByte } from '../../lib/memoryArray'
import {
  decrement16,
  increment16,
  joinRegisterPair,
  resolveTriStateBus,
  splitRegisterPair,
} from '../../lib/registerBus'
import BusBitRail from './BusBitRail.vue'

type AddressSource = 'input' | 'hl' | 'stepper' | null
type StepMode = 'increment' | 'decrement'

const h = ref(0x12)
const l = ref(0x34)
const addressInputText = ref('1234')
const addressInput = ref(0x1234)
const addressSource = ref<AddressSource>('hl')
const stepStored = ref<number | null>(null)
const stepMode = ref<StepMode>('increment')
const statusMessage = ref('HL ENABLE=1：H 和 L 已合成 1234，并正在驱动 16 位地址总线。')
const lastSignals = ref<string[]>(['HL ENABLE'])

const hlValue = computed(() => joinRegisterPair(h.value, l.value))
const stepCandidate = computed(() => {
  if (stepStored.value === null) return null
  return stepMode.value === 'increment'
    ? increment16(stepStored.value)
    : decrement16(stepStored.value)
})

const drivers = computed(() => [
  { source: 'ADDRESS IN', value: addressInput.value, enabled: addressSource.value === 'input' },
  { source: 'HL', value: hlValue.value, enabled: addressSource.value === 'hl' },
  { source: stepMode.value === 'increment' ? 'INCREMENTER +1' : 'DECREMENTER −1', value: stepCandidate.value ?? 0, enabled: addressSource.value === 'stepper' && stepCandidate.value !== null },
])
const addressBus = computed(() => resolveTriStateBus(drivers.value, 16))
const busValueLabel = computed(() => addressBus.value.status === 'valid'
  ? `${formatHexWord(addressBus.value.value!)} / ${addressBus.value.value}`
  : 'ZZZZ ZZZZ ZZZZ ZZZZ / FLOATING')

function formatHexWord(value: number): string {
  return value.toString(16).toUpperCase().padStart(4, '0')
}

function normalizeAddressInput() {
  const normalized = addressInputText.value.trim().toUpperCase().replace(/^0X/, '')
  if (!/^[0-9A-F]{1,4}$/.test(normalized)) {
    addressInputText.value = formatHexWord(addressInput.value)
    statusMessage.value = '地址必须是 0000 到 FFFF 之间的一至四位十六进制数。'
    return
  }
  addressInput.value = Number.parseInt(normalized, 16)
  addressInputText.value = formatHexWord(addressInput.value)
  statusMessage.value = `ADDRESS IN 已准备为 ${addressInputText.value}；选择它驱动总线后再按 HL CLOCK。`
}

function selectAddressSource(source: AddressSource) {
  addressSource.value = source
  lastSignals.value = source === 'input' ? ['ADDRESS IN ENABLE'] : source === 'hl' ? ['HL ENABLE'] : []
  if (source === null) statusMessage.value = '所有地址输出均已断开，地址总线处于 Z 状态。'
  else if (source === 'input') statusMessage.value = `ADDRESS IN ENABLE=1：${formatHexWord(addressInput.value)} 正在驱动地址总线。`
  else statusMessage.value = `HL ENABLE=1：${formatHexWord(hlValue.value)} 正在驱动地址总线。`
}

function clockHL() {
  if (addressBus.value.status !== 'valid' || addressBus.value.value === null) {
    statusMessage.value = '地址总线没有有效数值，HL CLOCK 本次没有写入。'
    return
  }
  const pair = splitRegisterPair(addressBus.value.value)
  h.value = pair.high
  l.value = pair.low
  lastSignals.value = [...lastSignals.value, 'HL CLOCK ↑']
  statusMessage.value = `HL CLOCK 上升沿：H 保存 ${formatHexByte(h.value)}，L 保存 ${formatHexByte(l.value)}，合起来是 ${formatHexWord(hlValue.value)}。`
}

function clockStepper() {
  if (addressBus.value.status !== 'valid' || addressBus.value.value === null) {
    statusMessage.value = '地址总线没有有效地址，STEP CLOCK 无法保存。'
    return
  }
  stepStored.value = addressBus.value.value
  addressSource.value = null
  lastSignals.value = [...lastSignals.value, 'STEP CLOCK ↑']
  statusMessage.value = `STEP CLOCK 保存了 ${formatHexWord(stepStored.value)}。模块现在能准备 +1 或 −1，但尚未修改 HL。`
}

function enableStep(mode: StepMode) {
  if (stepStored.value === null) {
    statusMessage.value = '请先让一个有效地址驱动总线，再按 STEP CLOCK 保存旧地址。'
    return
  }
  stepMode.value = mode
  addressSource.value = 'stepper'
  const signal = mode === 'increment' ? '+1 ENABLE' : '−1 ENABLE'
  lastSignals.value = [...lastSignals.value, signal]
  statusMessage.value = `${signal}=1：候选值 ${formatHexWord(stepCandidate.value!)} 正在驱动地址总线；HL 仍保持 ${formatHexWord(hlValue.value)}。`
}

function prepare1234() {
  addressInput.value = 0x1234
  addressInputText.value = '1234'
  addressSource.value = 'input'
  lastSignals.value = ['ADDRESS IN ENABLE']
  statusMessage.value = '已把 1234 放上地址总线；按 HL CLOCK 才会保存进 H 和 L。'
}

function quickStep(mode: StepMode) {
  const before = hlValue.value
  const after = mode === 'increment' ? increment16(before) : decrement16(before)
  stepStored.value = before
  stepMode.value = mode
  const pair = splitRegisterPair(after)
  h.value = pair.high
  l.value = pair.low
  addressSource.value = 'hl'
  lastSignals.value = ['HL ENABLE', 'STEP CLOCK ↑', mode === 'increment' ? '+1 ENABLE' : '−1 ENABLE', 'HL CLOCK ↑']
  statusMessage.value = `快捷操作展开为四个控制信号：${formatHexWord(before)} ${mode === 'increment' ? '+ 1' : '− 1'} → ${formatHexWord(after)}。`
}

function loadBoundary(value: number) {
  const pair = splitRegisterPair(value)
  h.value = pair.high
  l.value = pair.low
  addressSource.value = 'hl'
  stepStored.value = null
  lastSignals.value = ['HL ENABLE']
  statusMessage.value = `HL 已设为 ${formatHexWord(value)}；可用快捷按钮观察 16 位回绕。`
}
</script>

<template>
  <div class="hl-address-lab" data-testid="hl-address-lab">
    <div class="bus-types">
      <article><span>8-BIT DATA BUS</span><strong>传送什么字节？</strong><p>H、L 仍可分别作为两个普通的 8 位寄存器。</p></article>
      <article><span>16-BIT ADDRESS BUS</span><strong>访问哪个位置？</strong><p>H 是高字节，L 是低字节；组合后形成一个地址。</p></article>
    </div>

    <div class="hl-pair">
      <article><header><span>HIGH BYTE</span><strong>H</strong></header><div class="byte-bits"><i v-for="(bit,index) in decimalToBits(h,8)" :key="index" :class="{ on:bit===1 }">{{ bit }}</i></div><footer>0x{{ formatHexByte(h) }}</footer></article>
      <div class="join-mark"><span>高 8 位</span><strong>+</strong><span>低 8 位</span></div>
      <article><header><span>LOW BYTE</span><strong>L</strong></header><div class="byte-bits"><i v-for="(bit,index) in decimalToBits(l,8)" :key="index" :class="{ on:bit===1 }">{{ bit }}</i></div><footer>0x{{ formatHexByte(l) }}</footer></article>
      <div class="hl-result"><span>HL REGISTER PAIR</span><strong data-testid="hl-value">{{ formatHexWord(hlValue) }}</strong><p>H × 256 + L = {{ h }} × 256 + {{ l }} = {{ hlValue }}</p></div>
    </div>

    <div class="address-inputs">
      <label><span>EXTERNAL ADDRESS IN</span><input v-model="addressInputText" maxlength="6" aria-label="十六进制地址输入" @change="normalizeAddressInput"><strong>HEX</strong></label>
      <button type="button" :class="{ active:addressSource==='input' }" data-testid="address-input-enable" @click="selectAddressSource('input')"><span>ADDRESS IN ENABLE</span><strong>输入 → 地址总线</strong></button>
      <button type="button" :class="{ active:addressSource==='hl' }" data-testid="hl-enable" @click="selectAddressSource('hl')"><span>HL ENABLE</span><strong>HL → 地址总线</strong></button>
      <button type="button" data-testid="address-disable" @click="selectAddressSource(null)"><span>ALL DISABLE</span><strong>总线 → Z</strong></button>
      <button type="button" class="clock" data-testid="hl-clock" :disabled="addressBus.status!=='valid'" @click="clockHL"><span>HL CLOCK</span><strong>↑ 地址总线 → H/L</strong></button>
    </div>

    <BusBitRail :bits="addressBus.bits" label="16-BIT ADDRESS BUS" :status="addressBus.status === 'valid' ? 'address' : addressBus.status" :value-label="busValueLabel" />

    <div class="stepper-machine">
      <div class="stepper-register"><span>16-BIT STEPPER REGISTER</span><strong>{{ stepStored === null ? '----' : formatHexWord(stepStored) }}</strong><p>STEP CLOCK 只保存旧地址，不自动加减。</p></div>
      <button type="button" data-testid="stepper-clock" :disabled="addressBus.status!=='valid'" @click="clockStepper"><span>STEP CLOCK</span><strong>↑ 保存总线旧值</strong></button>
      <div class="candidate"><span>CANDIDATE OUTPUT</span><strong>{{ stepCandidate === null ? '----' : formatHexWord(stepCandidate) }}</strong><p>{{ stepMode === 'increment' ? '+1' : '−1' }} 的组合线路实时准备结果。</p></div>
      <div class="step-enables"><button type="button" data-testid="increment-enable" :disabled="stepStored===null" @click="enableStep('increment')">+1 ENABLE</button><button type="button" data-testid="decrement-enable" :disabled="stepStored===null" @click="enableStep('decrement')">−1 ENABLE</button></div>
    </div>

    <div class="guided-actions">
      <button type="button" data-testid="prepare-1234" @click="prepare1234"><span>PREPARE</span><strong>把 1234 放上总线</strong><small>下一步按 HL CLOCK</small></button>
      <button type="button" data-testid="quick-increment" @click="quickStep('increment')"><span>EXPAND SHORTCUT</span><strong>HL + 1</strong><small>展开四个内部控制信号</small></button>
      <button type="button" data-testid="quick-decrement" @click="quickStep('decrement')"><span>EXPAND SHORTCUT</span><strong>HL − 1</strong><small>展开四个内部控制信号</small></button>
      <button type="button" @click="loadBoundary(0xffff)"><span>WRAP EXAMPLE</span><strong>FFFF + 1</strong><small>先装入 FFFF</small></button>
      <button type="button" @click="loadBoundary(0)"><span>WRAP EXAMPLE</span><strong>0000 − 1</strong><small>先装入 0000</small></button>
    </div>

    <div class="signal-sequence" aria-live="polite">
      <div><span>LAST CONTROL PATH</span><ol><li v-for="(signal,index) in lastSignals" :key="`${signal}-${index}`">{{ signal }}</li></ol></div>
      <strong data-testid="hl-status">{{ statusMessage }}</strong>
    </div>
  </div>
</template>

<style scoped>
.hl-address-lab{display:grid;gap:13px}.bus-types{display:grid;grid-template-columns:1fr 1fr;gap:9px}.bus-types article{padding:14px;border:1px solid #354239;background:#0c120e}.bus-types article:first-child{border-left:4px solid #b7833b}.bus-types article:last-child{border-left:4px solid #6f906d}.bus-types span,.hl-pair header span,.hl-result span,.address-inputs span,.stepper-machine span,.guided-actions span,.signal-sequence span{color:#65736a;font:700 8px/1 var(--font-mono);letter-spacing:.1em}.bus-types strong{display:block;margin-top:8px;color:#cec8af;font:700 12px/1.2 var(--font-cn)}.bus-types p{margin-top:7px;color:#6d7a71;font:600 9px/1.5 var(--font-cn)}.hl-pair{display:grid;grid-template-columns:1fr auto 1fr 1.2fr;align-items:stretch;gap:10px;padding:13px;border:1px solid #344139;background:#080d0a}.hl-pair>article{display:grid;gap:10px;padding:12px;border:1px solid #3b483f;background:#101611}.hl-pair header{display:flex;align-items:center;justify-content:space-between}.hl-pair header strong{color:#dba64f;font:900 19px/1 var(--font-mono)}.byte-bits{display:grid;grid-template-columns:repeat(8,1fr);gap:3px}.byte-bits i{height:38px;display:grid;place-items:center;color:#68756c;border:1px solid #334037;background:#0b100d;font:800 6px/1 var(--font-mono);font-style:normal}.byte-bits i.on{color:#211608;border-color:#c08a3b;background:#d09a44}.hl-pair footer{color:#d3a04a;font:800 11px/1 var(--font-mono);text-align:right}.join-mark{display:grid;place-items:center;align-content:center;gap:7px;color:#69766d}.join-mark span{font:600 7px/1 var(--font-cn);writing-mode:vertical-lr}.join-mark strong{color:#d6a148;font:900 18px/1 var(--font-mono)}.hl-result{display:grid;place-items:center;align-content:center;gap:10px;padding:13px;border:1px solid #688665;background:#101912;text-align:center}.hl-result strong{color:#b7d0ad;font:900 clamp(25px,4vw,42px)/1 var(--font-mono);letter-spacing:.1em}.hl-result p{color:#778b78;font:700 9px/1.5 var(--font-mono)}.address-inputs{display:grid;grid-template-columns:1.2fr repeat(4,1fr);gap:7px}.address-inputs label,.address-inputs button{min-height:65px;display:grid;align-content:center;gap:8px;padding:10px;color:#78857b;border:1px solid #3a473e;background:#0d130e;text-align:left}.address-inputs label{grid-template-columns:1fr auto}.address-inputs label span{grid-column:1/-1}.address-inputs input{min-width:0;padding:8px;color:#b9d1b0;border:1px solid #526653;background:#070b09;font:900 12px/1 var(--font-mono);text-transform:uppercase}.address-inputs strong{font:800 9px/1.2 var(--font-mono)}.address-inputs button.active{color:#182017;border-color:#78a176;background:#759471}.address-inputs button.clock{color:#201609;border-color:#d4a04a;background:#c48d3a}.address-inputs button:disabled,.stepper-machine button:disabled{color:#576159;border-color:#303a33;background:#101511}.stepper-machine{display:grid;grid-template-columns:1.2fr .8fr 1.2fr .8fr;gap:8px;padding:12px;border:1px solid #3a473e;background:#080d0a}.stepper-register,.candidate{display:grid;gap:8px;padding:12px;border:1px solid #3b483f;background:#101611}.stepper-register strong,.candidate strong{color:#d7a34b;font:900 22px/1 var(--font-mono)}.stepper-register p,.candidate p{color:#69766d;font:600 8px/1.45 var(--font-cn)}.stepper-machine>button,.step-enables button{padding:10px;color:#d1cbb4;border:1px solid #55634e;background:#131b14;text-align:left}.stepper-machine>button span{display:block}.stepper-machine>button strong{display:block;margin-top:9px;font:800 9px/1.3 var(--font-cn)}.step-enables{display:grid;gap:6px}.step-enables button{font:800 9px/1 var(--font-mono);text-align:center}.guided-actions{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}.guided-actions button{min-height:78px;display:grid;align-content:center;gap:7px;padding:10px;color:#76837a;border:1px solid #3a473e;background:#0d130e;text-align:left}.guided-actions button:hover,.guided-actions button:focus-visible{border-color:#b3833c;outline:none}.guided-actions strong{color:#cbc6af;font:800 10px/1.2 var(--font-cn)}.guided-actions small{font:600 7px/1.3 var(--font-cn)}.signal-sequence{display:grid;grid-template-columns:1fr 2fr;align-items:center;gap:12px;padding:13px;border:1px solid #405041;background:#0c140e}.signal-sequence>div{display:grid;gap:9px}.signal-sequence ol{display:flex;flex-wrap:wrap;align-items:center;gap:5px;list-style:none}.signal-sequence li{padding:6px 8px;color:#d7a44d;border:1px solid #6d5634;font:800 7px/1 var(--font-mono)}.signal-sequence li+li:before{content:'→';margin-right:8px;color:#65736a}.signal-sequence>strong{color:#9aa999;font:600 10px/1.55 var(--font-cn)}@media(max-width:960px){.hl-pair{grid-template-columns:1fr auto 1fr}.hl-result{grid-column:1/-1}.address-inputs{grid-template-columns:repeat(2,1fr)}.address-inputs label{grid-column:1/-1}.stepper-machine{grid-template-columns:1fr 1fr}.guided-actions{grid-template-columns:repeat(3,1fr)}}@media(max-width:680px){.bus-types,.hl-pair,.address-inputs,.stepper-machine,.guided-actions,.signal-sequence{grid-template-columns:1fr}.join-mark{grid-template-columns:1fr auto 1fr}.join-mark span{writing-mode:horizontal-tb}.hl-result,.address-inputs label{grid-column:auto}.guided-actions{grid-template-columns:1fr 1fr}.guided-actions button:first-child{grid-column:1/-1}}
</style>
