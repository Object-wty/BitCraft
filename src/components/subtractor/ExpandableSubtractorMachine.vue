<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BinaryState } from '../../lib/logicGates'
import {
  numberToSubtractorBits,
  rippleSubtract,
  subtractorBitsToNumber,
  type SubtractorWidth,
} from '../../lib/subtractor'

const widthStops: SubtractorWidth[] = [2, 3, 4, 8]
const width = ref<SubtractorWidth>(2)
const inputABits = ref<BinaryState[]>([1, 0])
const inputBBits = ref<BinaryState[]>([0, 1])

const result = computed(() => rippleSubtract(inputABits.value, inputBBits.value))
const visualStages = computed(() => [...result.value.stages].reverse())
const inputAValue = computed(() => subtractorBitsToNumber(inputABits.value))
const inputBValue = computed(() => subtractorBitsToNumber(inputBBits.value))
const rawDifferenceValue = computed(() => (
  subtractorBitsToNumber(result.value.differenceBits)
))
const mathematicalValue = computed(() => inputAValue.value - inputBValue.value)
const maximumOperand = computed(() => 2 ** width.value - 1)
const nextWidth = computed(() => (
  widthStops[widthStops.indexOf(width.value) + 1] ?? null
))
const underflow = computed(() => result.value.borrowOut === 1)

function toggleBit(target: 'a' | 'b', arrayIndex: number) {
  const bits = target === 'a' ? inputABits.value : inputBBits.value
  const next = bits.map((bit, index) => (
    index === arrayIndex ? (bit === 1 ? 0 : 1) : bit
  ))
  if (target === 'a') inputABits.value = next
  else inputBBits.value = next
}

function resizeBits(
  bits: BinaryState[],
  nextWidth: SubtractorWidth,
): BinaryState[] {
  if (nextWidth > bits.length) {
    return [
      ...Array<BinaryState>(nextWidth - bits.length).fill(0),
      ...bits,
    ]
  }
  return bits.slice(-nextWidth)
}

function setWidth(nextWidth: SubtractorWidth) {
  inputABits.value = resizeBits(inputABits.value, nextWidth)
  inputBBits.value = resizeBits(inputBBits.value, nextWidth)
  width.value = nextWidth
}

function expandOneStep() {
  if (nextWidth.value) setWidth(nextWidth.value)
}

function loadValues(inputA: number, inputB: number) {
  inputABits.value = numberToSubtractorBits(inputA, width.value)
  inputBBits.value = numberToSubtractorBits(inputB, width.value)
}

function showBorrowChain() {
  loadValues(2 ** (width.value - 1), 1)
}

function showUnderflow() {
  loadValues(1, 2)
}

function resetToTwoBits() {
  width.value = 2
  inputABits.value = numberToSubtractorBits(2, 2)
  inputBBits.value = numberToSubtractorBits(1, 2)
}
</script>

<template>
  <div class="expandable-subtractor" data-testid="expandable-subtractor">
    <header class="machine-header">
      <div>
        <span>SCALABLE RIPPLE-BORROW SUBTRACTOR</span>
        <strong>同一个全减器，复制并串联</strong>
      </div>
      <div class="machine-stats">
        <b>{{ width }} 个全减器</b>
        <span>{{ width * 2 }} 个输入开关</span>
        <span>最大输入 {{ maximumOperand }}</span>
      </div>
    </header>

    <div class="two-bit-origin">
      <div class="single-fs-card">
        <span>先有 1 个全减器</span>
        <strong>只计算一列</strong>
        <small>A − B − BI → D + BO</small>
      </div>
      <div class="origin-arrow" aria-hidden="true">复制并连接 →</div>
      <div class="two-fs-diagram">
        <div><span>FS1</span><small>高位</small><b>接收 BI</b></div>
        <i aria-hidden="true">← FS0.BO 接入 FS1.BI ←</i>
        <div class="first"><span>FS0</span><small>最低位先算</small><b>BI 固定为 0</b></div>
      </div>
      <p>两个相同的全减器就能处理 A1A0 − B1B0。最低位没有更低一列，所以 FS0.BI 永远从 0 开始。</p>
    </div>

    <div class="machine-controls">
      <div class="example-buttons" aria-label="减法示例">
        <span>快速观察</span>
        <button type="button" data-testid="preset-borrow-chain" @click="showBorrowChain">
          <strong>查看连续借位</strong><small>{{ '1'.padStart(width, '0') }} 从 {{ `1${'0'.repeat(width - 1)}` }} 中减去</small>
        </button>
        <button type="button" data-testid="preset-underflow" @click="showUnderflow">
          <strong>查看最终欠位</strong><small>1 − 2 = −1</small>
        </button>
      </div>

      <div class="expansion-rail">
        <div class="rail-copy">
          <span>伸缩位宽</span>
          <strong>每增加一位，就多复制一个全减器</strong>
        </div>
        <div class="rail-stops" aria-label="减法器位数">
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
          data-testid="subtractor-expander-plus"
          @click="expandOneStep"
        ><span>＋</span><strong>{{ nextWidth ? `增加到 ${nextWidth} 位` : '已经扩展到 8 位' }}</strong></button>
        <button type="button" class="reset-width" @click="resetToTwoBits">回到 2 位示例</button>
      </div>
    </div>

    <section class="bit-column-panel" aria-labelledby="subtractor-column-title">
      <header>
        <div><span>BIT COLUMNS / 按位竖列</span><strong id="subtractor-column-title">一条竖列就是一个全减器</strong></div>
        <div class="operand-summary">
          <span>A = {{ inputABits.join('') }}<sub>2</sub> = {{ inputAValue }}<sub>10</sub></span>
          <span>B = {{ inputBBits.join('') }}<sub>2</sub> = {{ inputBValue }}<sub>10</sub></span>
        </div>
      </header>

      <div class="column-rule">
        <strong>竖着看：Aᵢ 开关 − Bᵢ 开关 − BI → FSᵢ → Dᵢ</strong>
        <span>横着看：每一列的 BO 向左接入下一列的 BI</span>
      </div>

      <div class="bit-columns-wrap">
        <div class="column-direction" aria-hidden="true">
          <span>高位 / BIT {{ width - 1 }}</span>
          <strong>← BO 传给左边的 BI ←</strong>
          <span>低位 / BIT 0 先算</span>
        </div>

        <div class="bit-columns" :style="{ '--bit-count': width }">
          <article
            v-for="stage in visualStages"
            :key="stage.bitIndex"
            class="bit-column"
            :class="{
              first: stage.bitIndex === 0,
              borrowing: stage.borrowIn === 1 || stage.borrowOut === 1,
            }"
            :data-testid="`subtractor-bit-column-${stage.bitIndex}`"
          >
            <header>
              <span>第 {{ stage.bitIndex }} 列</span>
              <strong>BIT {{ stage.bitIndex }} / FS{{ stage.bitIndex }}</strong>
            </header>

            <button
              type="button"
              class="column-switch"
              :class="{ on: stage.inputA === 1 }"
              :aria-label="`输入 A 的 BIT ${stage.bitIndex}，当前为 ${stage.inputA}`"
              :aria-pressed="stage.inputA === 1"
              :data-testid="`subtractor-a-bit-${width - stage.bitIndex - 1}`"
              @click="toggleBit('a', width - stage.bitIndex - 1)"
            ><span>A{{ stage.bitIndex }} 开关</span><i><b /></i><strong>{{ stage.inputA }}</strong></button>

            <button
              type="button"
              class="column-switch"
              :class="{ on: stage.inputB === 1 }"
              :aria-label="`输入 B 的 BIT ${stage.bitIndex}，当前为 ${stage.inputB}`"
              :aria-pressed="stage.inputB === 1"
              :data-testid="`subtractor-b-bit-${width - stage.bitIndex - 1}`"
              @click="toggleBit('b', width - stage.bitIndex - 1)"
            ><span>B{{ stage.bitIndex }} 开关</span><i><b /></i><strong>{{ stage.inputB }}</strong></button>

            <div class="down-wire" aria-hidden="true"><i /><span>A{{ stage.bitIndex }}、B{{ stage.bitIndex }} 向下进入同一个盒子</span></div>

            <div
              class="fs-cell"
              :class="{ active: stage.borrowIn === 1 || stage.borrowOut === 1 }"
              :data-testid="`expand-fs-${stage.bitIndex}`"
            >
              <span>FULL SUBTRACTOR</span>
              <strong>FS{{ stage.bitIndex }}</strong>
              <div class="cell-inputs">
                <b>A={{ stage.inputA }}</b><b>B={{ stage.inputB }}</b><b>BI={{ stage.borrowIn }}</b>
              </div>
              <div class="cell-outputs">
                <b>D={{ stage.difference }}</b><b>BO={{ stage.borrowOut }}</b>
              </div>
              <i
                v-if="stage.bitIndex > 0"
                class="borrow-link"
                :class="{ on: stage.borrowIn === 1 }"
                aria-hidden="true"
              >← BI={{ stage.borrowIn }}</i>
            </div>

            <div class="column-result" :class="{ on: stage.difference === 1 }">
              <span>D{{ stage.bitIndex }} 结果灯</span><i /><strong>{{ stage.difference }}</strong>
            </div>

            <small v-if="stage.bitIndex === 0" class="first-bi">起点：BI=0</small>
          </article>
        </div>
      </div>

      <footer>
        <strong>记忆方法：</strong>
        <span>最低位 FS0 先算；它的 BO 接到左边 FS1 的 BI。每多一位，就继续复制同样的全减器和这条连接。</span>
      </footer>
    </section>

    <section class="result-console" aria-labelledby="subtractor-result-title">
      <div class="result-copy">
        <span>REAL-TIME RESULT</span>
        <strong id="subtractor-result-title">开关一拨，整条借位链立即更新</strong>
        <p>{{ underflow ? '最终 BO=1：最高位仍然需要向机器外借位。' : '最终 BO=0：所有借位都已在更高位还清。' }}</p>
      </div>

      <div class="binary-equation" data-testid="subtractor-binary-result">
        <span>{{ inputABits.join('') }}<sub>2</sub></span>
        <b>−</b>
        <span>{{ inputBBits.join('') }}<sub>2</sub></span>
        <b>=</b>
        <strong>{{ result.differenceBits.join('') }}<sub>2</sub></strong>
        <small v-if="underflow">机器原始输出</small>
      </div>

      <div class="result-lamps" :style="{ '--lamp-count': width + 1 }" aria-label="差值与最终借位灯">
        <div class="borrow-final" :class="{ on: result.borrowOut === 1 }" data-testid="final-borrow-lamp">
          <span>FINAL BO</span><i /><b>{{ result.borrowOut }}</b>
        </div>
        <div
          v-for="(bit, index) in result.differenceBits"
          :key="index"
          :class="{ on: bit === 1 }"
        >
          <span>D{{ width - index - 1 }}</span><i /><b>{{ bit }}</b>
        </div>
      </div>

      <div class="decimal-equation" data-testid="subtractor-decimal-result">
        <span>十进制真实结果</span>
        <output>{{ inputAValue }} − {{ inputBValue }} = {{ mathematicalValue }}</output>
        <small v-if="!underflow">原始位值 {{ rawDifferenceValue }}，与真实结果相同</small>
        <small v-else>原始位值 {{ rawDifferenceValue }} 不能直接当作正数答案</small>
      </div>
    </section>

    <aside
      class="underflow-panel"
      :class="{ warning: underflow }"
      aria-live="polite"
      data-testid="underflow-status"
    >
      <div>
        <span>{{ underflow ? 'UNSIGNED UNDERFLOW' : 'BORROW RESOLVED' }}</span>
        <strong>{{ underflow ? '无符号机器发生欠位' : '借位已经在机器内部还清' }}</strong>
      </div>
      <p v-if="underflow">
        位灯显示的是机器原始输出：{{ rawDifferenceValue }} − 2<sup>{{ width }}</sup>
        = {{ rawDifferenceValue }} − {{ 2 ** width }} = <b>{{ mathematicalValue }}</b>。
        这里先只把它看成“最高位还欠一个借位”。
      </p>
      <p v-else>
        最终 BO=0，所以 {{ result.differenceBits.join('') }}<sub>2</sub>
        可以直接读作十进制 {{ rawDifferenceValue }}。
      </p>
    </aside>

    <div class="capacity-panel">
      <div><span>当前机器</span><strong>{{ width }} 位</strong><small>{{ width }} 个全减器</small></div>
      <div><span>单个输入最大</span><strong>{{ '1'.repeat(width) }}<sub>2</sub></strong><small>= {{ maximumOperand }}<sub>10</sub></small></div>
      <div class="capacity-result"><span>真实结果范围</span><strong>−{{ maximumOperand }} ～ {{ maximumOperand }}</strong><small>允许观察 A &lt; B</small></div>
      <p>从 2 位扩展到 8 位，单个输入会从最大 <b>3</b> 扩展到最大 <b>255</b>；组件只是不断复制，规则没有改变。</p>
    </div>
  </div>
</template>

<style scoped>
.expandable-subtractor {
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
.single-fs-card > span,
.example-buttons > span,
.underflow-panel span {
  color: #5f6e63;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: .12em;
}

.machine-header strong,
.bit-column-panel header strong { color: #c8c7b4; font: 700 12px/1.3 var(--font-cn); }
.machine-stats { display: flex; align-items: center; gap: 8px; }
.machine-stats b {
  padding: 7px 9px;
  color: #e1ad50;
  border: 1px solid #7e5e31;
  background: #19150d;
  font: 800 10px/1 var(--font-mono);
}
.machine-stats span { letter-spacing: 0; }

.two-bit-origin {
  display: grid;
  grid-template-columns: 1fr auto 1.65fr;
  align-items: stretch;
  gap: 10px;
  padding: 14px;
  border-bottom: 1px solid #303c34;
  background: #080d0a;
}
.single-fs-card {
  display: grid;
  align-content: center;
  gap: 8px;
  padding: 13px;
  border: 1px solid #6c5939;
  background: #15140d;
}
.single-fs-card strong { color: #d4c79f; font: 700 13px/1.3 var(--font-cn); }
.single-fs-card small { color: #8b978d; font: 700 9px/1 var(--font-mono); }
.origin-arrow {
  display: grid;
  place-items: center;
  color: #b07e38;
  font: 800 9px/1.4 var(--font-cn);
  text-align: center;
}
.two-fs-diagram {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;
}
.two-fs-diagram > div {
  min-height: 86px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 7px;
  color: #bcc2b3;
  border: 2px solid #536157;
  background: #0d130f;
}
.two-fs-diagram > div.first {
  color: #e0ad52;
  border-color: #9b7338;
  background: #19160e;
}
.two-fs-diagram span { font: 800 12px/1 var(--font-mono); }
.two-fs-diagram small { color: #637168; font: 700 8px/1 var(--font-cn); }
.two-fs-diagram b { color: #a77d40; font: 700 7px/1 var(--font-mono); }
.two-fs-diagram i { color: #d39a42; font: 800 8px/1.4 var(--font-cn); font-style: normal; text-align: center; }
.two-bit-origin p {
  grid-column: 1 / -1;
  margin: 0;
  color: #718077;
  font: 600 9px/1.5 var(--font-cn);
  text-align: center;
}

.machine-controls {
  display: grid;
  grid-template-columns: minmax(220px, .72fr) minmax(0, 2fr);
  border-bottom: 1px solid #303c34;
}
.example-buttons {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  padding: 14px;
  border-right: 1px solid #303c34;
  background: #0b100d;
}
.example-buttons > span { grid-column: 1 / -1; }
.example-buttons button {
  min-height: 58px;
  display: grid;
  gap: 6px;
  padding: 9px;
  color: #758279;
  border: 1px solid #3b493f;
  background: #0d130f;
  text-align: left;
}
.example-buttons button:hover,
.example-buttons button:focus-visible { color: #dfab51; border-color: #8d6a38; outline: none; }
.example-buttons strong { font: 700 9px/1.3 var(--font-cn); }
.example-buttons small { color: #59675e; font: 700 7px/1.3 var(--font-mono); }

.expansion-rail {
  display: grid;
  grid-template-columns: 1fr 2fr auto auto;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: #0d130f;
}
.rail-copy { display: grid; gap: 7px; }
.rail-copy strong { color: #bfc3b2; font: 700 10px/1.4 var(--font-cn); }
.rail-stops {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.rail-stops::before {
  content: '';
  position: absolute;
  left: 8%;
  right: 8%;
  top: 13px;
  height: 2px;
  background: #3e4b42;
}
.rail-stops button {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  gap: 5px;
  color: #66746a;
  background: transparent;
  font: 700 8px/1 var(--font-cn);
}
.rail-stops i {
  width: 15px;
  height: 15px;
  border: 3px solid #59675e;
  border-radius: 50%;
  background: #0d130f;
}
.rail-stops small { color: #4f5c53; font: 700 6px/1 var(--font-mono); }
.rail-stops button.reached i { border-color: #9c763f; background: #916227; }
.rail-stops button.active { color: #efba5b; }
.rail-stops button.active i {
  border-color: #efb659;
  background: #ffd979;
  box-shadow: 0 0 12px rgba(234, 174, 75, .55);
}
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
.reset-width {
  color: #718077;
  border-style: dashed;
  border-color: #465349;
  background: transparent;
  font: 700 8px/1 var(--font-cn);
}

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
.bit-columns-wrap {
  padding: 14px;
  border-bottom: 1px solid #303c34;
  background: #080d0a;
  overflow-x: auto;
}
.column-direction {
  min-width: 690px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 12px;
  padding-bottom: 10px;
  color: #657269;
  font: 700 7px/1 var(--font-mono);
}
.column-direction strong { color: #d39a42; text-align: center; }
.bit-columns {
  min-width: 690px;
  display: grid;
  grid-template-columns: repeat(var(--bit-count), minmax(112px, 1fr));
  gap: 24px;
  align-items: stretch;
}
.bit-column {
  position: relative;
  display: grid;
  grid-template-rows: auto auto auto auto 1fr auto auto;
  gap: 7px;
  padding: 9px;
  border: 1px solid #3d4b41;
  background: #0b100d;
  box-shadow: inset 0 3px #303d34;
}
.bit-column.first { border-color: #846638; background: #11120c; box-shadow: inset 0 3px #b27e37; }
.bit-column.borrowing { border-color: #8d6938; }
.bit-column > header {
  display: grid;
  place-items: center;
  gap: 5px;
  min-height: 42px;
  padding-bottom: 7px;
  border-bottom: 1px dashed #38463d;
  text-align: center;
}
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
.column-switch > i {
  grid-row: 1 / 3;
  grid-column: 2;
  width: 22px;
  height: 40px;
  display: flex;
  align-items: flex-end;
  padding: 3px;
  border: 2px solid #4b584f;
  background: #171e19;
}
.column-switch > i > b {
  width: 100%;
  height: 15px;
  background: #66736a;
  transition: transform .18s ease;
}
.column-switch.on { color: #e1ab50; border-color: #9b7237; background: #19160e; }
.column-switch.on > strong { color: #efbc5d; }
.column-switch.on > i { border-color: #bf893b; }
.column-switch.on > i > b {
  background: #e0a447;
  transform: translateY(-18px);
  box-shadow: 0 0 10px rgba(224, 164, 71, .45);
}
.down-wire {
  min-height: 37px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 4px;
  color: #69766d;
  text-align: center;
}
.down-wire i { width: 2px; height: 16px; background: #8c6938; }
.down-wire span { font: 600 6px/1.25 var(--font-cn); }

.fs-cell {
  position: relative;
  min-height: 119px;
  display: grid;
  align-content: center;
  gap: 8px;
  padding: 9px;
  color: #657269;
  border: 2px solid #536157;
  background: #111712;
  text-align: center;
}
.bit-column.first .fs-cell { color: #dca54a; border-color: #9b7238; background: #19160e; }
.fs-cell.active { border-color: #bd843a; box-shadow: inset 0 0 18px rgba(197, 139, 58, .1); }
.fs-cell > span { font: 700 7px/1 var(--font-mono); }
.fs-cell > strong { color: #bbc1b2; font: 800 13px/1.3 var(--font-mono); }
.cell-inputs,
.cell-outputs { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; }
.cell-inputs b,
.cell-outputs b {
  padding: 4px;
  color: #7d8a80;
  border: 1px solid #364239;
  font: 700 7px/1 var(--font-mono);
}
.cell-outputs b { color: #d7a148; }
.borrow-link {
  position: absolute;
  top: 50%;
  right: -34px;
  z-index: 3;
  width: 34px;
  color: #536159;
  font: 800 7px/1 var(--font-mono);
  font-style: normal;
  transform: translateY(-50%);
}
.borrow-link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -5px;
  height: 2px;
  background: #465249;
}
.borrow-link.on { color: #f0b452; text-shadow: 0 0 6px rgba(240, 180, 82, .55); }
.borrow-link.on::after { background: #e4a744; box-shadow: 0 0 7px rgba(228, 167, 68, .6); }
.column-result {
  min-height: 64px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 5px 7px;
  padding: 8px;
  color: #657269;
  border: 1px solid #354239;
  background: #0d130f;
}
.column-result span { font: 700 7px/1 var(--font-cn); }
.column-result i {
  grid-row: 1 / 3;
  grid-column: 2;
  width: 24px;
  height: 24px;
  border: 4px solid #47544b;
  border-radius: 50%;
  background: #263129;
}
.column-result strong { font: 800 13px/1 var(--font-mono); }
.column-result.on { color: #e2ad51; border-color: #856536; }
.column-result.on i { border-color: #e8b55b; background: #ffe08a; box-shadow: 0 0 14px rgba(255, 216, 119, .6); }
.first-bi {
  display: block;
  padding: 5px;
  color: #d6a149;
  border: 1px dashed #705833;
  font: 700 7px/1 var(--font-mono);
  text-align: center;
}
.bit-column-panel > footer {
  display: flex;
  gap: 8px;
  padding: 11px 14px;
  color: #758279;
  border-bottom: 1px solid #303c34;
  background: #101510;
  font: 600 9px/1.55 var(--font-cn);
}
.bit-column-panel > footer strong { color: #d9a34a; white-space: nowrap; }

.result-console {
  display: grid;
  grid-template-columns: 1.1fr 1.3fr 1.65fr 1.1fr;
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
.binary-equation {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 7px;
  padding: 12px;
  color: #8e9b91;
  font: 800 11px/1 var(--font-mono);
}
.binary-equation b { color: #8c6937; }
.binary-equation strong { color: #e2ad50; font-size: 14px; }
.binary-equation small { width: 100%; color: #c77967; font: 700 7px/1 var(--font-cn); text-align: center; }
.result-lamps {
  display: grid;
  grid-template-columns: repeat(var(--lamp-count), minmax(40px, 1fr));
  gap: 4px;
  padding: 8px;
  overflow-x: auto;
}
.result-lamps > div {
  min-width: 40px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 5px;
  color: #66736a;
  border: 1px solid #344139;
  background: #0a0f0c;
}
.result-lamps span { font: 700 6px/1 var(--font-mono); }
.result-lamps i {
  width: 18px;
  height: 18px;
  border: 3px solid #47544b;
  border-radius: 50%;
  background: #263129;
}
.result-lamps b { font: 800 9px/1 var(--font-mono); }
.result-lamps > div.on { color: #e8b153; border-color: #856536; }
.result-lamps > div.on i { border-color: #e8b55b; background: #ffe08a; box-shadow: 0 0 13px rgba(255, 216, 119, .6); }
.result-lamps > div.borrow-final { border-style: dashed; }
.result-lamps > div.borrow-final.on { color: #e18a72; border-color: #9f5d4d; }
.result-lamps > div.borrow-final.on i { border-color: #d97863; background: #f0aa81; box-shadow: 0 0 13px rgba(217, 120, 99, .55); }
.decimal-equation {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  padding: 11px;
  text-align: center;
}
.decimal-equation > span { color: #657269; font: 700 7px/1 var(--font-cn); }
.decimal-equation output { color: #9fbe96; font: 800 18px/1 var(--font-mono); }
.decimal-equation small { color: #dda64a; font: 700 8px/1.4 var(--font-cn); }

.underflow-panel {
  display: grid;
  grid-template-columns: minmax(190px, .6fr) 1.6fr;
  align-items: center;
  gap: 18px;
  margin: 0 14px 14px;
  padding: 14px;
  color: #718078;
  border: 1px solid #466047;
  background: #101711;
}
.underflow-panel > div { display: grid; gap: 7px; }
.underflow-panel strong { color: #a9c3a2; font: 700 12px/1.4 var(--font-cn); }
.underflow-panel p { font: 600 10px/1.65 var(--font-cn); }
.underflow-panel p b { color: #b9d4b1; font-family: var(--font-mono); }
.underflow-panel.warning { color: #a6867e; border-color: #8b5045; background: #19110f; }
.underflow-panel.warning span { color: #a96858; }
.underflow-panel.warning strong,
.underflow-panel.warning p b { color: #e4937d; }

.capacity-panel {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 0 14px 14px;
  background: #080d0a;
}
.capacity-panel > div {
  min-height: 83px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 7px;
  border: 1px solid #3b493f;
  background: #0d130f;
  text-align: center;
}
.capacity-panel strong { color: #c6c6b3; font: 800 18px/1 var(--font-mono); }
.capacity-panel small { color: #68766c; font: 700 8px/1 var(--font-mono); }
.capacity-panel .capacity-result { border-color: #816438; background: #17150e; }
.capacity-panel .capacity-result strong { color: #e1ac4f; font-size: 14px; }
.capacity-panel p {
  grid-column: 1 / -1;
  margin: 0;
  padding: 10px;
  color: #738078;
  border-left: 3px solid #9b7138;
  background: #101510;
  font: 600 9px/1.5 var(--font-cn);
  text-align: center;
}
.capacity-panel p b { color: #e0aa4e; font-family: var(--font-mono); }

@media (max-width: 1180px) {
  .machine-controls { grid-template-columns: 1fr; }
  .example-buttons { border-right: 0; border-bottom: 1px solid #303c34; }
}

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
  .capacity-panel,
  .underflow-panel { grid-template-columns: 1fr; }
  .capacity-panel p { grid-column: 1; }
  .two-fs-diagram { grid-template-columns: 1fr; }
  .two-fs-diagram i { transform: rotate(90deg); }
  .example-buttons { grid-template-columns: 1fr; }
  .example-buttons > span { grid-column: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .column-switch > i > b { transition: none; }
  .column-switch.on > i > b,
  .rail-stops button.active i,
  .result-lamps > div.on i,
  .column-result.on i,
  .borrow-link.on::after { box-shadow: none; }
}
</style>

