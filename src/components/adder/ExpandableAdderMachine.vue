<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  adderBitsToNumber,
  numberToAdderBits,
  rippleAdd,
} from '../../lib/adder'
import type { BinaryState } from '../../lib/logicGates'

type ExpandableWidth = 2 | 3 | 4 | 8

const widthStops: ExpandableWidth[] = [2, 3, 4, 8]
const width = ref<ExpandableWidth>(2)
const inputABits = ref<BinaryState[]>([1, 1])
const inputBBits = ref<BinaryState[]>([1, 1])

const result = computed(() => rippleAdd(inputABits.value, inputBBits.value))
const visualStages = computed(() => [...result.value.stages].reverse())
const outputBits = computed(() => [result.value.carryOut, ...result.value.sumBits])
const inputAValue = computed(() => adderBitsToNumber(inputABits.value))
const inputBValue = computed(() => adderBitsToNumber(inputBBits.value))
const resultValue = computed(() => inputAValue.value + inputBValue.value)
const maximumOperand = computed(() => 2 ** width.value - 1)
const maximumSum = computed(() => maximumOperand.value * 2)
const nextWidth = computed(() => widthStops[widthStops.indexOf(width.value) + 1] ?? null)

function toggleBit(target: 'a' | 'b', index: number) {
  const bits = target === 'a' ? inputABits.value : inputBBits.value
  const next = bits.map((bit, bitIndex) =>
    bitIndex === index ? (bit === 1 ? 0 : 1) : bit,
  )
  if (target === 'a') inputABits.value = next
  else inputBBits.value = next
}

function resizeBits(bits: BinaryState[], nextWidth: ExpandableWidth): BinaryState[] {
  if (nextWidth > bits.length) {
    return [...Array<BinaryState>(nextWidth - bits.length).fill(0), ...bits]
  }
  return bits.slice(-nextWidth)
}

function setWidth(nextWidth: ExpandableWidth) {
  inputABits.value = resizeBits(inputABits.value, nextWidth)
  inputBBits.value = resizeBits(inputBBits.value, nextWidth)
  width.value = nextWidth
}

function expandOneStep() {
  if (nextWidth.value) setWidth(nextWidth.value)
}

function resetToTwoBits() {
  width.value = 2
  inputABits.value = numberToAdderBits(3, 2)
  inputBBits.value = numberToAdderBits(3, 2)
}
</script>

<template>
  <div class="expandable-adder" data-testid="expandable-adder">
    <header class="machine-header">
      <div>
        <span>SCALABLE RIPPLE-CARRY ADDER</span>
        <strong>同一个全加器，复制并串联</strong>
      </div>
      <div class="machine-stats">
        <b>{{ width }} 个全加器</b>
        <span>{{ width * 2 }} 个输入开关</span>
        <span>最大输入 {{ maximumOperand }}</span>
      </div>
    </header>

    <div class="two-bit-origin">
      <div class="single-fa-card">
        <span>先有 1 个全加器</span>
        <strong>只计算一列</strong>
        <small>A + B + CI → S + CO</small>
      </div>
      <div class="origin-arrow" aria-hidden="true">复制并连接 →</div>
      <div class="two-fa-diagram">
        <div><span>FA1</span><small>高位</small></div>
        <i aria-hidden="true">← CO 接入 CI ←</i>
        <div class="first"><span>FA0</span><small>低位先算</small></div>
      </div>
      <p>两个相同的全加器就能同时处理 A1A0 与 B1B0。FA0 的 CO 会成为 FA1 的 CI。</p>
    </div>

    <div class="expansion-rail">
      <div class="rail-copy">
        <span>伸缩位宽</span>
        <strong>每增加一位，就多复制一个全加器</strong>
      </div>
      <div class="rail-stops" aria-label="加法器位数">
        <button
          v-for="stop in widthStops"
          :key="stop"
          type="button"
          :class="{ active: width === stop, reached: width >= stop }"
          :aria-pressed="width === stop"
          @click="setWidth(stop)"
        ><i /><span>{{ stop }} 位</span><small>{{ 2 ** stop }} 种数</small></button>
      </div>
      <button
        type="button"
        class="expand-button"
        :disabled="!nextWidth"
        data-testid="expander-plus"
        @click="expandOneStep"
      ><span>＋</span><strong>{{ nextWidth ? `增加到 ${nextWidth} 位` : '已经扩展到 8 位' }}</strong></button>
      <button type="button" class="reset-width" @click="resetToTwoBits">回到 2 位示例</button>
    </div>

    <section class="bit-column-panel" aria-labelledby="bit-column-title">
      <header>
        <div><span>BIT COLUMNS / 按位竖列</span><strong id="bit-column-title">一条竖列就是一个全加器</strong></div>
        <div class="operand-summary"><span>A = {{ inputABits.join('') }}<sub>2</sub> = {{ inputAValue }}<sub>10</sub></span><span>B = {{ inputBBits.join('') }}<sub>2</sub> = {{ inputBValue }}<sub>10</sub></span></div>
      </header>

      <div class="column-rule">
        <strong>竖着看：Aᵢ 开关 + Bᵢ 开关 → FAᵢ → Sᵢ</strong>
        <span>横着看：每一列的 CO 向左接入下一列的 CI</span>
      </div>

      <div class="bit-columns-wrap">
        <div class="column-direction" aria-hidden="true"><span>高位 / BIT {{ width - 1 }}</span><strong>← CO 传给左边的 CI ←</strong><span>低位 / BIT 0 先算</span></div>
        <div class="bit-columns" :style="{ '--bit-count': width }">
          <article
            v-for="stage in visualStages"
            :key="stage.bitIndex"
            class="bit-column"
            :class="{ first: stage.bitIndex === 0 }"
            :data-testid="`bit-column-${stage.bitIndex}`"
          >
            <header><span>第 {{ stage.bitIndex }} 列</span><strong>BIT {{ stage.bitIndex }} / FA{{ stage.bitIndex }}</strong></header>

            <button
              type="button"
              class="column-switch"
              :class="{ on: stage.inputA === 1 }"
              :aria-label="`输入 A 的 BIT ${stage.bitIndex}，当前为 ${stage.inputA}`"
              :aria-pressed="stage.inputA === 1"
              :data-testid="`expand-a-bit-${width - stage.bitIndex - 1}`"
              @click="toggleBit('a', width - stage.bitIndex - 1)"
            ><span>A{{ stage.bitIndex }} 开关</span><i><b /></i><strong>{{ stage.inputA }}</strong></button>

            <button
              type="button"
              class="column-switch"
              :class="{ on: stage.inputB === 1 }"
              :aria-label="`输入 B 的 BIT ${stage.bitIndex}，当前为 ${stage.inputB}`"
              :aria-pressed="stage.inputB === 1"
              :data-testid="`expand-b-bit-${width - stage.bitIndex - 1}`"
              @click="toggleBit('b', width - stage.bitIndex - 1)"
            ><span>B{{ stage.bitIndex }} 开关</span><i><b /></i><strong>{{ stage.inputB }}</strong></button>

            <div class="down-wire" aria-hidden="true"><i /><span>A{{ stage.bitIndex }}、B{{ stage.bitIndex }} 向下进入同一个盒子</span></div>

            <div class="fa-cell" :data-testid="`expand-fa-${stage.bitIndex}`">
              <span>FULL ADDER</span>
              <strong>FA{{ stage.bitIndex }}</strong>
              <div class="cell-inputs"><b>A={{ stage.inputA }}</b><b>B={{ stage.inputB }}</b><b>CI={{ stage.carryIn }}</b></div>
              <div class="cell-outputs"><b>S={{ stage.sum }}</b><b>CO={{ stage.carryOut }}</b></div>
              <i v-if="stage.bitIndex > 0" class="carry-link" aria-hidden="true">← C{{ stage.bitIndex }}</i>
            </div>

            <div class="column-result" :class="{ on: stage.sum === 1 }"><span>S{{ stage.bitIndex }} 结果灯</span><i /><strong>{{ stage.sum }}</strong></div>
          </article>
        </div>
      </div>

      <footer><strong>记忆方法：</strong><span>不要把横着的一排 A 开关看成一个全加器。A 是一个数；每条竖列才是处理同一位的全加器。</span></footer>
    </section>

    <section class="result-console" aria-labelledby="result-console-title">
      <div class="result-copy">
        <span>REAL-TIME RESULT</span>
        <strong id="result-console-title">开关一拨，所有全加器立即重新计算</strong>
        <p>这里的 {{ inputABits.join('') }} 和 {{ inputBBits.join('') }} 是二进制，不是十进制写法。</p>
      </div>

      <div class="binary-equation" data-testid="expand-binary-result">
        <span>{{ inputABits.join('') }}<sub>2</sub></span>
        <b>+</b>
        <span>{{ inputBBits.join('') }}<sub>2</sub></span>
        <b>=</b>
        <strong>{{ outputBits.join('') }}<sub>2</sub></strong>
      </div>

      <div class="result-lamps" :style="{ '--lamp-count': width + 1 }" aria-label="结果灯">
        <div v-for="(bit, index) in outputBits" :key="index" :class="{ on: bit === 1, carry: index === 0 }">
          <span>{{ index === 0 ? `C${width}` : `S${width - index}` }}</span>
          <i />
          <b>{{ bit }}</b>
        </div>
      </div>

      <div class="decimal-equation" data-testid="expand-decimal-result">
        <span>十进制结果</span>
        <output>{{ inputAValue }} + {{ inputBValue }} = {{ resultValue }}</output>
        <small v-if="width === 2 && inputAValue === 3 && inputBValue === 3">也就是：11₂ + 11₂ = 6₁₀</small>
      </div>
    </section>

    <div class="capacity-panel">
      <div><span>当前机器</span><strong>{{ width }} 位</strong><small>{{ width }} 个全加器</small></div>
      <div><span>单个输入最大</span><strong>{{ '1'.repeat(width) }}<sub>2</sub></strong><small>= {{ maximumOperand }}<sub>10</sub></small></div>
      <div class="capacity-result"><span>两数相加最大</span><strong>{{ maximumSum }}</strong><small>{{ maximumOperand }} + {{ maximumOperand }}</small></div>
      <p>从 2 位扩展到 8 位，能表示的单个输入会从 <b>3</b> 跃升到 <b>255</b>。</p>
    </div>
  </div>
</template>

<style scoped>
.expandable-adder {
  border: 1px solid #3c4a40;
  background: #090e0b;
  box-shadow: 5px 5px 0 #050705;
}

.machine-header,
.bit-column-panel > header {
  min-height: 66px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 0 16px;
  border-bottom: 1px solid #344139;
  background: #101611;
}

.machine-header > div:first-child,
.bit-column-panel > header > div { display: grid; gap: 7px; }
.machine-header span,
.bit-column-panel header span,
.result-copy > span,
.capacity-panel span,
.rail-copy > span,
.single-fa-card > span {
  color: #5f6e63;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: .12em;
}

.machine-header strong,
.bit-column-panel header strong { color: #c8c7b4; font: 700 12px/1.3 var(--font-cn); }
.machine-stats { display: flex; align-items: center; gap: 8px; }
.machine-stats b { padding: 7px 9px; color: #e1ad50; border: 1px solid #7e5e31; background: #19150d; font: 800 10px/1 var(--font-mono); }

.two-bit-origin {
  display: grid;
  grid-template-columns: 1fr auto 1.6fr;
  align-items: stretch;
  gap: 10px;
  padding: 14px;
  border-bottom: 1px solid #303c34;
  background: #080d0a;
}

.single-fa-card {
  display: grid;
  align-content: center;
  gap: 8px;
  padding: 13px;
  border: 1px solid #6c5939;
  background: #15140d;
}

.single-fa-card strong { color: #d4c79f; font: 700 13px/1.3 var(--font-cn); }
.single-fa-card small { color: #8b978d; font: 700 9px/1 var(--font-mono); }
.origin-arrow { display: grid; place-items: center; color: #b07e38; font: 800 9px/1.4 var(--font-cn); text-align: center; }
.two-fa-diagram { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; }
.two-fa-diagram > div { min-height: 80px; display: grid; place-items: center; align-content: center; gap: 7px; color: #bcc2b3; border: 2px solid #536157; background: #0d130f; }
.two-fa-diagram > div.first { color: #e0ad52; border-color: #9b7338; background: #19160e; }
.two-fa-diagram span { font: 800 12px/1 var(--font-mono); }
.two-fa-diagram small { color: #637168; font: 700 8px/1 var(--font-cn); }
.two-fa-diagram i { color: #d39a42; font: 800 8px/1 var(--font-cn); font-style: normal; }
.two-bit-origin p { grid-column: 1 / -1; margin: 0; color: #718077; font: 600 9px/1.5 var(--font-cn); text-align: center; }

.expansion-rail {
  display: grid;
  grid-template-columns: 1fr 2fr auto auto;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border-bottom: 1px solid #303c34;
  background: #0d130f;
}

.rail-copy { display: grid; gap: 7px; }
.rail-copy strong { color: #bfc3b2; font: 700 10px/1.4 var(--font-cn); }
.rail-stops { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.rail-stops::before { content: ''; position: absolute; left: 8%; right: 8%; top: 13px; height: 2px; background: #3e4b42; }
.rail-stops button { position: relative; z-index: 1; display: grid; place-items: center; gap: 5px; color: #66746a; background: transparent; font: 700 8px/1 var(--font-cn); }
.rail-stops i { width: 15px; height: 15px; border: 3px solid #59675e; border-radius: 50%; background: #0d130f; }
.rail-stops small { color: #4f5c53; font: 700 6px/1 var(--font-mono); }
.rail-stops button.reached i { border-color: #9c763f; background: #916227; }
.rail-stops button.active { color: #efba5b; }
.rail-stops button.active i { border-color: #efb659; background: #ffd979; box-shadow: 0 0 12px rgba(234, 174, 75, .55); }
.expand-button,
.reset-width {
  min-height: 43px;
  padding: 0 12px;
  color: #201607;
  border: 1px solid #dfa84b;
  background: #ce9239;
  box-shadow: 2px 2px 0 #050705;
}
.expand-button { display: flex; align-items: center; gap: 8px; }
.expand-button > span { font: 800 22px/1 var(--font-mono); }
.expand-button > strong { font: 700 9px/1 var(--font-cn); }
.expand-button:disabled { color: #657269; border-color: #414e45; background: #111713; opacity: .65; }
.reset-width { color: #718077; border-style: dashed; border-color: #465349; background: transparent; font: 700 8px/1 var(--font-cn); }

.bit-column-panel > header { min-height: 62px; }
.operand-summary { color: #94a58f; font: 800 9px/1.35 var(--font-mono); text-align: right; }
.operand-summary sub { color: #617067; }

.column-rule {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 11px 15px;
  border-bottom: 1px solid #303c34;
  background: #15140d;
}

.column-rule strong { color: #e1ad51; font: 700 10px/1.4 var(--font-cn); }
.column-rule span { color: #78857c; font: 600 9px/1.4 var(--font-cn); }
.bit-columns-wrap { padding: 14px; border-bottom: 1px solid #303c34; background: #080d0a; overflow-x: auto; }
.column-direction { min-width: 690px; display: grid; grid-template-columns: auto 1fr auto; gap: 12px; padding-bottom: 10px; color: #657269; font: 700 7px/1 var(--font-mono); }
.column-direction strong { color: #d39a42; text-align: center; }
.bit-columns { min-width: 690px; display: grid; grid-template-columns: repeat(var(--bit-count), minmax(112px, 1fr)); gap: 24px; align-items: stretch; }

.bit-column {
  position: relative;
  display: grid;
  grid-template-rows: auto auto auto auto 1fr auto;
  gap: 7px;
  padding: 9px;
  border: 1px solid #3d4b41;
  background: #0b100d;
  box-shadow: inset 0 3px #303d34;
}

.bit-column.first { border-color: #846638; background: #11120c; box-shadow: inset 0 3px #b27e37; }
.bit-column > header { display: grid; place-items: center; gap: 5px; min-height: 42px; padding-bottom: 7px; border-bottom: 1px dashed #38463d; text-align: center; }
.bit-column > header span { color: #66736a; font: 700 7px/1 var(--font-cn); }
.bit-column > header strong { color: #d3c494; font: 800 9px/1 var(--font-mono); }

.column-switch {
  min-height: 66px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 5px 8px;
  padding: 8px;
  color: #647168;
  border: 1px solid #38453c;
  background: #0d130f;
  text-align: left;
}

.column-switch:hover,
.column-switch:focus-visible { border-color: #916d38; outline: none; }
.column-switch > span { font: 700 7px/1 var(--font-mono); }
.column-switch > strong { color: #8a968d; font: 800 17px/1 var(--font-mono); }
.column-switch > i { grid-row: 1 / 3; grid-column: 2; width: 22px; height: 40px; display: flex; align-items: flex-end; padding: 3px; border: 2px solid #4b584f; background: #171e19; }
.column-switch > i > b { width: 100%; height: 15px; background: #66736a; transition: transform .18s ease; }
.column-switch.on { color: #e1ab50; border-color: #9b7237; background: #19160e; }
.column-switch.on > strong { color: #efbc5d; }
.column-switch.on > i { border-color: #bf893b; }
.column-switch.on > i > b { background: #e0a447; transform: translateY(-18px); box-shadow: 0 0 10px rgba(224, 164, 71, .45); }

.down-wire { min-height: 37px; display: grid; place-items: center; align-content: center; gap: 4px; color: #69766d; text-align: center; }
.down-wire i { width: 2px; height: 16px; background: #8c6938; box-shadow: 0 0 6px rgba(216, 155, 64, .35); }
.down-wire span { font: 600 6px/1.25 var(--font-cn); }

.fa-cell { position: relative; min-height: 115px; display: grid; align-content: center; gap: 8px; padding: 9px; color: #657269; border: 2px solid #536157; background: #111712; text-align: center; }
.bit-column.first .fa-cell { color: #dca54a; border-color: #9b7238; background: #19160e; }
.fa-cell > span { font: 700 7px/1 var(--font-mono); }
.fa-cell > strong { color: #bbc1b2; font: 800 13px/1.3 var(--font-mono); }
.cell-inputs,
.cell-outputs { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; }
.cell-inputs b,
.cell-outputs b { padding: 4px; color: #7d8a80; border: 1px solid #364239; font: 700 7px/1 var(--font-mono); }
.cell-outputs b { color: #d7a148; }
.carry-link { position: absolute; top: 50%; right: -34px; z-index: 3; width: 34px; color: #d39a42; font: 800 7px/1 var(--font-mono); font-style: normal; transform: translateY(-50%); }

.column-result { min-height: 64px; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 5px 7px; padding: 8px; color: #657269; border: 1px solid #354239; background: #0d130f; }
.column-result span { font: 700 7px/1 var(--font-cn); }
.column-result i { grid-row: 1 / 3; grid-column: 2; width: 24px; height: 24px; border: 4px solid #47544b; border-radius: 50%; background: #263129; }
.column-result strong { font: 800 13px/1 var(--font-mono); }
.column-result.on { color: #e2ad51; border-color: #856536; }
.column-result.on i { border-color: #e8b55b; background: #ffe08a; box-shadow: 0 0 14px rgba(255, 216, 119, .6); }

.bit-column-panel > footer { display: flex; gap: 8px; padding: 11px 14px; color: #758279; border-bottom: 1px solid #303c34; background: #101510; font: 600 9px/1.55 var(--font-cn); }
.bit-column-panel > footer strong { color: #d9a34a; white-space: nowrap; }

.result-console {
  display: grid;
  grid-template-columns: 1.1fr 1.35fr 1.6fr 1fr;
  align-items: stretch;
  gap: 9px;
  padding: 14px;
  background: #080d0a;
}

.result-copy,
.binary-equation,
.result-lamps,
.decimal-equation { border: 1px solid #3b493f; background: #0d130f; }
.result-copy { display: grid; align-content: center; gap: 8px; padding: 11px; }
.result-copy strong { color: #c2c4b3; font: 700 11px/1.45 var(--font-cn); }
.result-copy p { color: #68766c; font: 600 8px/1.5 var(--font-cn); }
.binary-equation { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 7px; padding: 12px; color: #8e9b91; font: 800 11px/1 var(--font-mono); }
.binary-equation b { color: #8c6937; }
.binary-equation strong { color: #e2ad50; font-size: 14px; }
.result-lamps { display: grid; grid-template-columns: repeat(var(--lamp-count), minmax(40px, 1fr)); gap: 4px; padding: 8px; overflow-x: auto; }
.result-lamps > div { min-width: 40px; display: grid; place-items: center; align-content: center; gap: 5px; color: #66736a; border: 1px solid #344139; background: #0a0f0c; }
.result-lamps span { font: 700 6px/1 var(--font-mono); }
.result-lamps i { width: 18px; height: 18px; border: 3px solid #47544b; border-radius: 50%; background: #263129; }
.result-lamps b { font: 800 9px/1 var(--font-mono); }
.result-lamps > div.on { color: #e8b153; border-color: #856536; }
.result-lamps > div.on i { border-color: #e8b55b; background: #ffe08a; box-shadow: 0 0 13px rgba(255, 216, 119, .6); }
.result-lamps > div.carry { border-style: dashed; }
.decimal-equation { display: grid; place-items: center; align-content: center; gap: 8px; padding: 11px; text-align: center; }
.decimal-equation > span { color: #657269; font: 700 7px/1 var(--font-cn); }
.decimal-equation output { color: #9fbe96; font: 800 19px/1 var(--font-mono); }
.decimal-equation small { color: #dda64a; font: 700 8px/1.4 var(--font-cn); }

.capacity-panel { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 0 14px 14px; background: #080d0a; }
.capacity-panel > div { min-height: 83px; display: grid; place-items: center; align-content: center; gap: 7px; border: 1px solid #3b493f; background: #0d130f; text-align: center; }
.capacity-panel strong { color: #c6c6b3; font: 800 18px/1 var(--font-mono); }
.capacity-panel small { color: #68766c; font: 700 8px/1 var(--font-mono); }
.capacity-panel .capacity-result { border-color: #816438; background: #17150e; }
.capacity-panel .capacity-result strong { color: #e1ac4f; }
.capacity-panel p { grid-column: 1 / -1; margin: 0; padding: 10px; color: #738078; border-left: 3px solid #9b7138; background: #101510; font: 600 9px/1.5 var(--font-cn); text-align: center; }
.capacity-panel p b { color: #e0aa4e; font-family: var(--font-mono); }

@media (max-width: 1020px) {
  .machine-header,
  .bit-column-panel > header { align-items: flex-start; flex-direction: column; padding: 14px; }
  .operand-summary { text-align: left; }
  .two-bit-origin { grid-template-columns: 1fr; }
  .origin-arrow { min-height: 34px; transform: rotate(90deg); }
  .expansion-rail { grid-template-columns: 1fr; }
  .result-console { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 680px) {
  .machine-stats { flex-wrap: wrap; }
  .column-rule { align-items: flex-start; flex-direction: column; }
  .result-console,
  .capacity-panel { grid-template-columns: 1fr; }
  .capacity-panel p { grid-column: 1; }
  .two-fa-diagram { grid-template-columns: 1fr; }
  .two-fa-diagram i { transform: rotate(90deg); text-align: center; }
}

@media (prefers-reduced-motion: reduce) {
  .column-switch > i > b { transition: none; }
  .column-switch.on > i > b,
  .rail-stops button.active i,
  .result-lamps > div.on i,
  .column-result.on i { box-shadow: none; }
}
</style>
