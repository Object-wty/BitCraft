<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  bitsToDecimal,
  clampDecimal,
  decimalToBits,
  incrementWithCarry,
  maximumForWidth,
  toggleBit,
  type Bit,
  type BitWidth,
} from '../../lib/binary'

const width = ref<BitWidth>(4)
const decimalValue = ref(5)
const rangeNotice = ref('')

const bits = computed(() => decimalToBits(decimalValue.value, width.value))
const maximum = computed(() => maximumForWidth(width.value))
const binaryText = computed(() => bits.value.join(''))
const bitColumns = computed(() =>
  bits.value.map((bit, index) => ({
    bit,
    index,
    exponent: width.value - index - 1,
    weight: 2 ** (width.value - index - 1),
  })),
)
const equationParts = computed(() =>
  bitColumns.value.filter((column) => column.bit === 1).map((column) => column.weight),
)
const presets = computed(() =>
  width.value === 4 ? [0, 1, 5, 10, 15] : [0, 1, 42, 85, 170, 255],
)

const counterBits = ref<Bit[]>(decimalToBits(7, 4))
const counterRunning = ref(false)
const counterAnimating = ref(false)
const counterOverflow = ref(false)
const activeCarryIndex = ref<number | null>(null)
const carryPath = ref<number[]>([])
const counterBefore = ref(7)
let carryTimers: Array<ReturnType<typeof setTimeout>> = []
let autoTimer: ReturnType<typeof setTimeout> | undefined

const counterValue = computed(() => bitsToDecimal(counterBits.value))
const counterBinaryText = computed(() => counterBits.value.join(''))
const counterDigits = computed(() =>
  String(counterValue.value)
    .padStart(width.value === 4 ? 2 : 3, '0')
    .split(''),
)

const practiceTargets = computed(() => (width.value === 4 ? [5, 10, 13] : [42, 85, 170]))
const practiceIndex = ref(0)
const practiceBits = ref<Bit[]>(decimalToBits(0, 4))
const practiceValue = computed(() => bitsToDecimal(practiceBits.value))
const practiceTarget = computed(() => practiceTargets.value[practiceIndex.value])
const practiceSolved = computed(() => practiceValue.value === practiceTarget.value)
const practiceEquationParts = computed(() =>
  practiceBits.value.flatMap((bit, index) =>
    bit === 1 ? [2 ** (practiceBits.value.length - index - 1)] : [],
  ),
)

function clearCarryTimers() {
  carryTimers.forEach((timer) => clearTimeout(timer))
  carryTimers = []
  if (autoTimer) clearTimeout(autoTimer)
  autoTimer = undefined
}

function resetCarryState() {
  clearCarryTimers()
  counterRunning.value = false
  counterAnimating.value = false
  activeCarryIndex.value = null
  carryPath.value = []
  counterOverflow.value = false
}

function setWidth(nextWidth: BitWidth) {
  if (nextWidth === width.value) return
  const previousValue = decimalValue.value
  resetCarryState()
  width.value = nextWidth
  decimalValue.value = clampDecimal(previousValue, nextWidth)
  counterBits.value = decimalToBits(clampDecimal(counterValue.value, nextWidth), nextWidth)
  practiceIndex.value = 0
  practiceBits.value = decimalToBits(0, nextWidth)
  rangeNotice.value =
    nextWidth === 4 && previousValue > 15 ? '4 位最大值为 15，数值已限制到 15。' : ''
}

function updateDecimal(rawValue: string) {
  const parsed = Number(rawValue)
  const normalized = clampDecimal(parsed, width.value)
  decimalValue.value = normalized
  rangeNotice.value = parsed > maximum.value ? `${width.value} 位最大值为 ${maximum.value}。` : ''
}

function toggleMainBit(index: number) {
  decimalValue.value = bitsToDecimal(toggleBit(bits.value, index))
  rangeNotice.value = ''
}

function setPreset(value: number) {
  decimalValue.value = clampDecimal(value, width.value)
  rangeNotice.value = ''
}

function finishCounterStep(overflow: boolean) {
  activeCarryIndex.value = null
  counterOverflow.value = overflow
  counterAnimating.value = false
  carryPath.value = []
  carryTimers = []

  if (counterRunning.value) {
    autoTimer = setTimeout(stepCounter, 520)
  }
}

function stepCounter() {
  if (counterAnimating.value) return
  if (autoTimer) clearTimeout(autoTimer)
  autoTimer = undefined

  const result = incrementWithCarry(counterBits.value)
  counterBefore.value = counterValue.value
  counterOverflow.value = false
  counterAnimating.value = true
  carryPath.value = result.flippedIndices

  result.flippedIndices.forEach((bitIndex, order) => {
    const timer = setTimeout(() => {
      activeCarryIndex.value = bitIndex
      const next = [...counterBits.value]
      next[bitIndex] = result.bits[bitIndex]!
      counterBits.value = next
    }, order * 180)
    carryTimers.push(timer)
  })

  const finishTimer = setTimeout(
    () => finishCounterStep(result.overflow),
    result.flippedIndices.length * 180 + 80,
  )
  carryTimers.push(finishTimer)
}

function toggleAutoCounter() {
  if (counterRunning.value) {
    counterRunning.value = false
    if (autoTimer) clearTimeout(autoTimer)
    autoTimer = undefined
    return
  }

  counterRunning.value = true
  if (!counterAnimating.value) stepCounter()
}

function resetCounter() {
  resetCarryState()
  counterBits.value = decimalToBits(0, width.value)
  counterBefore.value = 0
}

function togglePracticeBit(index: number) {
  if (practiceSolved.value) return
  practiceBits.value = toggleBit(practiceBits.value, index)
}

function nextPractice() {
  practiceIndex.value = (practiceIndex.value + 1) % practiceTargets.value.length
  practiceBits.value = decimalToBits(0, width.value)
}

function resetPractice() {
  practiceIndex.value = 0
  practiceBits.value = decimalToBits(0, width.value)
}

onBeforeUnmount(clearCarryTimers)
</script>

<template>
  <section class="binary-lab" aria-labelledby="binary-lab-title">
    <header class="lab-bar">
      <div class="lab-title">
        <span class="lab-led" aria-hidden="true" />
        <h2 id="binary-lab-title">NUMBER_SYSTEM / 数制转换实验台</h2>
      </div>
      <div class="width-selector" aria-label="选择二进制位数">
        <span>BIT WIDTH</span>
        <button
          type="button"
          :class="{ active: width === 4 }"
          data-testid="width-4"
          @click="setWidth(4)"
        >4 BIT</button>
        <button
          type="button"
          :class="{ active: width === 8 }"
          data-testid="width-8"
          @click="setWidth(8)"
        >8 BIT</button>
      </div>
    </header>

    <section class="converter-section section-block" aria-labelledby="converter-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 01</span><h3 id="converter-title">同一个数，两种写法</h3></div>
        <p>十进制按 10 的幂计数，二进制按 2 的幂计数。</p>
      </header>

      <div class="converter-stage">
        <div class="decimal-console">
          <div class="console-label"><span>DECIMAL INPUT</span><span>BASE 10</span></div>
          <label for="decimal-number">十进制数</label>
          <div class="decimal-input-wrap">
            <input
              id="decimal-number"
              :value="decimalValue"
              data-testid="decimal-input"
              type="number"
              min="0"
              :max="maximum"
              inputmode="numeric"
              @input="updateDecimal(($event.target as HTMLInputElement).value)"
            />
            <sub>10</sub>
          </div>
          <div class="decimal-range">RANGE 0—{{ maximum }}</div>
          <div class="preset-row">
            <button v-for="preset in presets" :key="preset" type="button" @click="setPreset(preset)">
              {{ preset }}
            </button>
          </div>
          <p v-if="rangeNotice" class="range-notice" role="status">{{ rangeNotice }}</p>
        </div>

        <div class="conversion-arrow" aria-hidden="true">
          <span>⇄</span><small>同一个值</small>
        </div>

        <div class="binary-console">
          <div class="console-label"><span>BINARY SWITCH BANK</span><span>BASE 2</span></div>
          <div class="bit-bank" :class="`bits-${width}`">
            <button
              v-for="column in bitColumns"
              :key="column.index"
              type="button"
              class="bit-switch"
              :class="{ on: column.bit === 1 }"
              :aria-label="`位权 ${column.weight}，当前为 ${column.bit}`"
              :aria-pressed="column.bit === 1"
              :data-testid="`main-bit-${column.index}`"
              @click="toggleMainBit(column.index)"
            >
              <span class="bit-address">B{{ column.exponent }}</span>
              <span class="bit-lamp" aria-hidden="true"><i /></span>
              <strong>{{ column.bit }}</strong>
              <small>2<sup>{{ column.exponent }}</sup> = {{ column.weight }}</small>
              <em>贡献 {{ column.bit ? column.weight : 0 }}</em>
            </button>
          </div>
          <div class="binary-readout">
            <output data-testid="binary-output">{{ binaryText }}</output><sub>2</sub>
          </div>
        </div>
      </div>

      <div class="equation-strip" aria-live="polite">
        <span>POSITIONAL VALUE</span>
        <strong>
          {{ decimalValue }}<sub>10</sub>
          = {{ equationParts.length ? equationParts.join(' + ') : '0' }}
          = {{ binaryText }}<sub>2</sub>
        </strong>
      </div>
    </section>

    <section class="counter-section section-block" aria-labelledby="counter-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 02</span><h3 id="counter-title">进位是怎样发生的？</h3></div>
        <p>最低位装满后归零，并把“1”交给左边一位。</p>
      </header>

      <div class="counter-stage">
        <div class="decimal-odometer">
          <div class="console-label"><span>DECIMAL ODOMETER</span><span>×10</span></div>
          <div class="digit-wheels">
            <span v-for="(digit, index) in counterDigits" :key="index">{{ digit }}</span>
          </div>
          <small>{{ counterBefore }} + 1 = {{ counterValue }}</small>
        </div>

        <div class="counter-plus" aria-hidden="true">+1</div>

        <div class="binary-counter">
          <div class="console-label"><span>BINARY RIPPLE COUNTER</span><span>×2</span></div>
          <div class="carry-rail" :class="`bits-${width}`" aria-hidden="true">
            <span
              v-for="(_, index) in counterBits"
              :key="index"
              :class="{ active: activeCarryIndex === index, visited: carryPath.includes(index) }"
            >C</span>
          </div>
          <div class="counter-bits" :class="`bits-${width}`">
            <div
              v-for="(bit, index) in counterBits"
              :key="index"
              class="counter-bit"
              :class="{ on: bit === 1, carrying: activeCarryIndex === index }"
              :data-testid="`counter-bit-${index}`"
            >
              <span>{{ 2 ** (counterBits.length - index - 1) }}</span>
              <strong>{{ bit }}</strong>
            </div>
          </div>
          <output class="counter-binary-output" data-testid="counter-output">{{ counterBinaryText }}<sub>2</sub></output>
        </div>
      </div>

      <div class="counter-controls">
        <button
          class="lab-button primary"
          data-testid="counter-step"
          type="button"
          :disabled="counterAnimating || counterRunning"
          @click="stepCounter"
        >单步 +1</button>
        <button class="lab-button" data-testid="counter-auto" type="button" @click="toggleAutoCounter">
          {{ counterRunning ? '暂停计数' : '自动计数' }}
        </button>
        <button class="lab-button quiet" type="button" @click="resetCounter">归零</button>
        <span v-if="counterAnimating" class="carry-message">进位正在向左传递…</span>
        <span v-else-if="counterOverflow" class="overflow-message" role="status">
          OVERFLOW：{{ width }} 位已装满，回到 {{ '0'.repeat(width) }}
        </span>
        <span v-else class="counter-hint">试试从 7 走到 8，观察 0111 → 1000</span>
      </div>
    </section>

    <section class="practice-section section-block" aria-labelledby="practice-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 03</span><h3 id="practice-title">用开关拼出目标数字</h3></div>
        <p>不要输入答案，只能亲手切换二进制位。</p>
      </header>

      <div class="practice-stage">
        <div class="target-card">
          <span>TARGET DECIMAL</span>
          <strong>{{ practiceTarget }}<sub>10</sub></strong>
          <small>任务 {{ practiceIndex + 1 }} / {{ practiceTargets.length }}</small>
        </div>

        <div class="practice-bank" :class="`bits-${width}`">
          <button
            v-for="(bit, index) in practiceBits"
            :key="index"
            type="button"
            :class="{ on: bit === 1 }"
            :disabled="practiceSolved"
            :aria-label="`练习位权 ${2 ** (practiceBits.length - index - 1)}，当前为 ${bit}`"
            :aria-pressed="bit === 1"
            :data-testid="`practice-bit-${index}`"
            @click="togglePracticeBit(index)"
          >
            <span>{{ 2 ** (practiceBits.length - index - 1) }}</span>
            <strong>{{ bit }}</strong>
          </button>
        </div>

        <div class="practice-meter" :class="{ solved: practiceSolved }">
          <span>CURRENT VALUE</span>
          <output data-testid="practice-value">{{ practiceValue }}<sub>10</sub></output>
          <small>{{ practiceBits.join('') }}<sub>2</sub></small>
        </div>
      </div>

      <div class="practice-result" aria-live="polite">
        <template v-if="practiceSolved">
          <div>
            <span>✓ MATCH</span>
            <strong>
              {{ practiceTarget }} = {{ practiceEquationParts.length ? practiceEquationParts.join(' + ') : '0' }}
            </strong>
          </div>
          <button class="lab-button primary" data-testid="next-practice" type="button" @click="nextPractice">
            下一题
          </button>
        </template>
        <template v-else>
          <span>还差 {{ Math.abs(practiceTarget - practiceValue) }}，继续切换位开关。</span>
          <button class="lab-button quiet" type="button" @click="resetPractice">重置练习</button>
        </template>
      </div>
    </section>

    <footer class="logic-bridge">
      <span class="bridge-icon" aria-hidden="true">01</span>
      <div>
        <strong>从继电器到二进制，再到逻辑门</strong>
        <p>
          继电器释放时可以记作 0，吸合时可以记作 1。现在我们已经能用一排继电器表示数字；
          下一章将加入与、或、非门，让这些二进制位开始做判断和运算。
        </p>
      </div>
      <span class="next-chapter">NEXT // LOGIC GATES</span>
    </footer>
  </section>
</template>

<style scoped>
.binary-lab {
  overflow: hidden;
  color: #aeb9ae;
  border: 2px solid #3b493f;
  background: #090d0f;
  box-shadow: 8px 8px 0 #050607;
}

.lab-bar {
  min-height: 54px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 0 18px;
  border-bottom: 1px solid #37463c;
  background: #101511;
}

.lab-title,
.width-selector {
  display: flex;
  align-items: center;
}

.lab-title {
  gap: 10px;
}

.lab-title h2,
.width-selector {
  font: 700 10px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.lab-title h2 {
  color: #bdc8bc;
}

.lab-led {
  width: 9px;
  height: 9px;
  border: 1px solid #85a07f;
  background: #78a26f;
  box-shadow: 0 0 10px rgba(120, 162, 111, 0.55);
}

.width-selector {
  gap: 7px;
  color: #68766c;
}

.width-selector > span {
  margin-right: 5px;
}

.width-selector button {
  min-height: 30px;
  padding: 0 10px;
  color: #69756c;
  border: 1px solid #405046;
  background: #0a0e0b;
}

.width-selector button.active {
  color: #1c160a;
  border-color: #d7a448;
  background: #d09a42;
}

.section-block {
  padding: 28px 24px;
  border-bottom: 1px solid #354238;
}

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 20px;
}

.section-heading div > span,
.console-label,
.equation-strip > span,
.target-card > span,
.practice-meter > span {
  color: #657368;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.14em;
}

.section-heading h3 {
  margin-top: 8px;
  color: #d7d0b9;
  font: 700 18px/1.2 var(--font-cn);
  letter-spacing: 0.06em;
}

.section-heading p {
  max-width: 430px;
  color: #6c786e;
  font: 400 11px/1.6 var(--font-cn);
  text-align: right;
}

.converter-stage {
  display: grid;
  grid-template-columns: minmax(220px, 0.65fr) 70px minmax(440px, 1.35fr);
  gap: 18px;
}

.decimal-console,
.binary-console,
.decimal-odometer,
.binary-counter,
.target-card,
.practice-meter {
  border: 1px solid #3c4a40;
  background: #0b100c;
  box-shadow: 4px 4px 0 #050705;
}

.decimal-console,
.binary-console {
  min-width: 0;
  padding: 16px;
}

.console-label {
  display: flex;
  justify-content: space-between;
}

.console-label span:last-child {
  color: #46544a;
}

.decimal-console label {
  display: block;
  margin-top: 24px;
  color: #738077;
  font: 600 10px/1 var(--font-cn);
}

.decimal-input-wrap {
  display: flex;
  align-items: flex-end;
  gap: 5px;
  margin-top: 8px;
  padding-bottom: 8px;
  border-bottom: 2px solid #627266;
}

.decimal-input-wrap input {
  width: 100%;
  min-width: 0;
  color: #e4c577;
  outline: none;
  background: transparent;
  font: 800 clamp(38px, 5vw, 64px)/1 var(--font-mono);
  letter-spacing: -0.05em;
}

sub {
  color: #7f8e82;
  font: 700 10px/1 var(--font-mono);
}

.decimal-range {
  margin-top: 8px;
  color: #49564d;
  font: 700 8px/1 var(--font-mono);
}

.preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 18px;
}

.preset-row button {
  min-width: 34px;
  min-height: 29px;
  padding: 0 7px;
  color: #78857a;
  border: 1px solid #3c493f;
  background: #111713;
  font: 700 9px/1 var(--font-mono);
}

.preset-row button:hover,
.preset-row button:focus-visible {
  color: #e2bb68;
  border-color: #9d773d;
  outline: none;
}

.range-notice {
  margin-top: 12px;
  color: #d29b53;
  font: 600 10px/1.5 var(--font-cn);
}

.conversion-arrow {
  display: grid;
  place-content: center;
  place-items: center;
  color: #9e7740;
}

.conversion-arrow span {
  font: 800 30px/1 var(--font-mono);
}

.conversion-arrow small {
  margin-top: 7px;
  color: #5d685f;
  font: 600 8px/1 var(--font-cn);
}

.bit-bank,
.counter-bits,
.carry-rail,
.practice-bank {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}

.bits-8 {
  grid-template-columns: repeat(8, minmax(0, 1fr));
}

.bit-bank {
  margin-top: 14px;
}

.bit-switch {
  min-width: 0;
  min-height: 148px;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 7px;
  color: #67746a;
  border: 1px solid #354238;
  background: #0c110e;
}

.bit-switch:hover,
.bit-switch:focus-visible {
  border-color: #8d7040;
  outline: none;
}

.bit-address {
  color: #48554b;
  font: 700 7px/1 var(--font-mono);
  letter-spacing: 0.1em;
}

.bit-lamp {
  width: 31px;
  height: 31px;
  display: grid;
  place-items: center;
  border: 3px solid #4e5a51;
  border-radius: 50%;
  background: #151b17;
  box-shadow: inset 0 0 0 4px #0a0e0b;
}

.bit-lamp i {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #37433a;
}

.bit-switch strong {
  color: #748178;
  font: 800 21px/1 var(--font-mono);
}

.bit-switch small,
.bit-switch em {
  font-style: normal;
  white-space: nowrap;
}

.bit-switch small {
  color: #8a958b;
  font: 700 9px/1 var(--font-mono);
}

.bit-switch em {
  color: #4e5a51;
  font: 600 8px/1 var(--font-cn);
}

.bit-switch.on {
  border-color: #a57d3e;
  background: #19170f;
  box-shadow: inset 0 -3px #cb913c;
}

.bit-switch.on .bit-lamp {
  border-color: #f0c36b;
  background: #d28f38;
  box-shadow: inset 0 0 0 4px #704a20, 0 0 18px rgba(235, 169, 68, 0.42);
}

.bit-switch.on .bit-lamp i {
  background: #ffe99c;
  box-shadow: 0 0 9px #ffe99c;
}

.bit-switch.on strong,
.bit-switch.on small {
  color: #efc46f;
}

.binary-readout {
  display: flex;
  justify-content: flex-end;
  align-items: flex-end;
  gap: 5px;
  margin-top: 14px;
  padding: 10px 12px;
  color: #9ec596;
  border: 1px solid #405047;
  background: #08100a;
}

.binary-readout output {
  overflow-x: auto;
  font: 800 clamp(22px, 3vw, 34px)/1 var(--font-mono);
  letter-spacing: 0.1em;
}

.equation-strip {
  min-height: 66px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 22px;
  margin-top: 18px;
  padding: 0 18px;
  border: 1px solid #3d4a40;
  background: #0c110d;
}

.equation-strip strong {
  color: #c6d2c3;
  font: 700 clamp(14px, 2vw, 20px)/1.5 var(--font-mono);
  text-align: right;
}

.counter-section {
  background: #0b0f0c;
}

.counter-stage {
  display: grid;
  grid-template-columns: minmax(190px, 0.45fr) 64px minmax(450px, 1.55fr);
  gap: 18px;
  align-items: center;
}

.decimal-odometer,
.binary-counter {
  min-width: 0;
  padding: 16px;
}

.digit-wheels {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 22px;
}

.digit-wheels span {
  width: 53px;
  height: 72px;
  display: grid;
  place-items: center;
  color: #e5ce91;
  border: 2px solid #5c594a;
  background:
    linear-gradient(transparent 48%, #312f27 48% 52%, transparent 52%),
    #171913;
  font: 800 39px/1 var(--font-mono);
  box-shadow: inset 0 8px #11120f, inset 0 -8px #11120f;
}

.decimal-odometer > small {
  display: block;
  margin-top: 15px;
  color: #626d64;
  font: 700 10px/1 var(--font-mono);
  text-align: center;
}

.counter-plus {
  color: #a17b40;
  font: 800 21px/1 var(--font-mono);
  text-align: center;
}

.carry-rail {
  margin-top: 18px;
}

.carry-rail span {
  height: 20px;
  display: grid;
  place-items: center;
  color: #39463c;
  border-bottom: 2px solid #303b33;
  font: 700 7px/1 var(--font-mono);
}

.carry-rail span.visited {
  border-color: #8d6b38;
}

.carry-rail span.active {
  color: #211606;
  border-color: #efb557;
  background: #d8963c;
  box-shadow: 0 0 11px rgba(216, 150, 60, 0.45);
}

.counter-bits {
  margin-top: 7px;
}

.counter-bit,
.practice-bank button {
  min-width: 0;
  display: grid;
  place-items: center;
  align-content: center;
  border: 1px solid #36433a;
  background: #0d120e;
}

.counter-bit {
  min-height: 70px;
  gap: 7px;
}

.counter-bit span,
.practice-bank button span {
  color: #4e5b51;
  font: 700 7px/1 var(--font-mono);
}

.counter-bit strong,
.practice-bank button strong {
  color: #707e73;
  font: 800 20px/1 var(--font-mono);
}

.counter-bit.on,
.practice-bank button.on {
  border-color: #9b783e;
  background: #1b180f;
  box-shadow: inset 0 -3px #c58d3a;
}

.counter-bit.on strong,
.practice-bank button.on strong {
  color: #ecc06b;
}

.counter-bit.carrying {
  outline: 2px solid #f0b44e;
  outline-offset: 2px;
  animation: carry-pulse 260ms steps(2) infinite;
}

.counter-binary-output {
  display: block;
  margin-top: 12px;
  color: #9ec496;
  font: 800 20px/1 var(--font-mono);
  letter-spacing: 0.1em;
  text-align: right;
}

.counter-controls,
.practice-result {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 18px;
}

.lab-button {
  min-height: 40px;
  padding: 0 14px;
  color: #a3ada3;
  border: 1px solid #4a584e;
  background: #121713;
  font: 700 10px/1 var(--font-cn);
  letter-spacing: 0.08em;
  box-shadow: 3px 3px 0 #050705;
}

.lab-button:hover:not(:disabled),
.lab-button:focus-visible:not(:disabled) {
  color: #efd08b;
  border-color: #a27a3c;
  outline: none;
}

.lab-button:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.lab-button.primary {
  color: #1b160c;
  border-color: #e3b15c;
  background: #d69a43;
}

.lab-button.quiet {
  color: #6f7b71;
  border-style: dashed;
  background: transparent;
}

.carry-message,
.overflow-message,
.counter-hint {
  margin-left: auto;
  font: 600 9px/1.5 var(--font-cn);
}

.carry-message,
.overflow-message {
  color: #d6a34f;
}

.counter-hint {
  color: #58645b;
}

.practice-section {
  background: #090d0b;
}

.practice-stage {
  display: grid;
  grid-template-columns: minmax(150px, 0.4fr) minmax(430px, 1.4fr) minmax(150px, 0.4fr);
  gap: 18px;
  align-items: stretch;
}

.target-card,
.practice-meter {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 11px;
  padding: 16px;
  text-align: center;
}

.target-card strong {
  color: #efc36f;
  font: 800 38px/1 var(--font-mono);
}

.target-card small,
.practice-meter small {
  color: #566159;
  font: 700 9px/1 var(--font-mono);
}

.practice-bank {
  padding: 16px;
  border: 1px solid #3d4a40;
  background: #0c110d;
}

.practice-bank button {
  min-height: 92px;
  gap: 8px;
}

.practice-bank button:not(:disabled):hover,
.practice-bank button:not(:disabled):focus-visible {
  border-color: #9f7c42;
  outline: none;
}

.practice-bank button:disabled {
  cursor: default;
}

.practice-meter output {
  color: #9fc596;
  font: 800 34px/1 var(--font-mono);
}

.practice-meter.solved {
  border-color: #829b76;
  box-shadow: inset 0 -3px #78986e, 4px 4px 0 #050705;
}

.practice-result {
  min-height: 53px;
  justify-content: space-between;
  padding: 0 14px;
  border: 1px solid #354238;
  background: #0c110d;
}

.practice-result div {
  display: grid;
  gap: 5px;
}

.practice-result div span {
  color: #8fbc85;
  font: 800 9px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.practice-result div strong,
.practice-result > span {
  color: #79857a;
  font: 600 10px/1.4 var(--font-cn);
}

.logic-bridge {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 15px;
  padding: 22px 24px;
  color: #758178;
  background: #10130f;
}

.bridge-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  color: #d2a04c;
  border: 1px solid #826538;
  font: 800 9px/1 var(--font-mono);
}

.logic-bridge strong {
  color: #c1baa5;
  font: 700 11px/1 var(--font-cn);
}

.logic-bridge p {
  margin-top: 6px;
  font: 400 11px/1.65 var(--font-cn);
}

.next-chapter {
  color: #5e6a61;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.1em;
}

@keyframes carry-pulse {
  50% { filter: brightness(1.35); }
}

@media (max-width: 1120px) {
  .converter-stage,
  .counter-stage {
    grid-template-columns: 1fr;
  }

  .conversion-arrow,
  .counter-plus {
    transform: rotate(90deg);
  }

  .practice-stage {
    grid-template-columns: 1fr;
  }

  .target-card,
  .practice-meter {
    min-height: 120px;
  }
}

@media (max-width: 720px) {
  .lab-bar,
  .section-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .lab-bar {
    padding: 13px 14px;
  }

  .width-selector {
    width: 100%;
  }

  .width-selector button {
    flex: 1;
  }

  .section-block {
    padding: 24px 14px;
  }

  .section-heading p {
    text-align: left;
  }

  .bit-bank,
  .counter-bits,
  .carry-rail {
    min-width: calc(var(--bit-count, 4) * 70px);
  }

  .binary-console,
  .binary-counter,
  .practice-bank {
    overflow-x: auto;
  }

  .bits-8 {
    --bit-count: 8;
  }

  .practice-bank {
    min-width: 0;
    grid-template-columns: repeat(4, minmax(60px, 1fr));
    overflow-x: auto;
  }

  .practice-bank.bits-8 {
    grid-template-columns: repeat(8, minmax(60px, 1fr));
  }

  .bit-switch {
    min-height: 132px;
  }

  .bit-switch em {
    display: none;
  }

  .equation-strip {
    grid-template-columns: 1fr;
    gap: 9px;
    padding: 14px;
  }

  .equation-strip strong {
    text-align: left;
  }

  .counter-controls,
  .practice-result {
    align-items: stretch;
    flex-direction: column;
  }

  .carry-message,
  .overflow-message,
  .counter-hint {
    margin: 6px 0 0;
  }

  .logic-bridge {
    grid-template-columns: auto 1fr;
    padding: 18px 14px;
  }

  .next-chapter {
    grid-column: 1 / -1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .counter-bit.carrying {
    animation: none;
  }
}
</style>
