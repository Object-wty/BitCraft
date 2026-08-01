<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { fullAdd, halfAdd } from '../../lib/adder'
import { evaluateGate, getTruthTable, type BinaryState } from '../../lib/logicGates'
import LogicGateSymbol from '../logic/LogicGateSymbol.vue'
import AdderBlockSymbol from './AdderBlockSymbol.vue'

function flip(value: BinaryState): BinaryState {
  return value === 1 ? 0 : 1
}

const xorA = ref<BinaryState>(0)
const xorB = ref<BinaryState>(0)
const xorOutput = computed(() => evaluateGate('xor', xorA.value, xorB.value))
const orOutput = computed(() => evaluateGate('or', xorA.value, xorB.value))
const xorTruthTable = getTruthTable('xor')

const halfA = ref<BinaryState>(0)
const halfB = ref<BinaryState>(0)
const halfResult = computed(() => halfAdd(halfA.value, halfB.value))
const halfDecimalValue = computed(() => halfA.value + halfB.value)

const fullA = ref<BinaryState>(0)
const fullB = ref<BinaryState>(0)
const fullCarryIn = ref<BinaryState>(0)
const fullResult = computed(() => fullAdd(fullA.value, fullB.value, fullCarryIn.value))
const fullInputCount = computed(() => fullA.value + fullB.value + fullCarryIn.value)
const activeFullStage = ref(0)
let stageTimers: Array<ReturnType<typeof setTimeout>> = []

const fullTruthTable = computed(() => {
  const bits: BinaryState[] = [0, 1]
  return bits.flatMap((inputA) =>
    bits.flatMap((inputB) =>
      bits.map((carryIn) => ({ inputA, inputB, carryIn, ...fullAdd(inputA, inputB, carryIn) })),
    ),
  )
})

function clearStageTimers() {
  stageTimers.forEach((timer) => clearTimeout(timer))
  stageTimers = []
}

function animateFullAdder() {
  clearStageTimers()
  activeFullStage.value = 1
  stageTimers.push(setTimeout(() => { activeFullStage.value = 2 }, 180))
  stageTimers.push(setTimeout(() => { activeFullStage.value = 3 }, 360))
  stageTimers.push(setTimeout(() => { activeFullStage.value = 0 }, 720))
}

function toggleFullInput(target: 'a' | 'b' | 'carry') {
  if (target === 'a') fullA.value = flip(fullA.value)
  if (target === 'b') fullB.value = flip(fullB.value)
  if (target === 'carry') fullCarryIn.value = flip(fullCarryIn.value)
  animateFullAdder()
}

onBeforeUnmount(clearStageTimers)
</script>

<template>
  <section class="section-block" aria-labelledby="xor-title">
    <header class="section-heading">
      <div><span>EXPERIMENT 01</span><h3 id="xor-title">异或门：只允许“二选一”</h3></div>
      <p>或门接受一个或两个 1；异或门只在两个输入不相同时点亮。</p>
    </header>

    <div class="xor-layout">
      <div class="xor-console">
        <div class="bit-controls" aria-label="异或门输入">
          <button type="button" :class="{ on: xorA }" :aria-pressed="xorA === 1" data-testid="xor-a" @click="xorA = flip(xorA)">
            <span>INPUT A</span><strong>{{ xorA }}</strong><small>{{ xorA ? 'ON' : 'OFF' }}</small>
          </button>
          <button type="button" :class="{ on: xorB }" :aria-pressed="xorB === 1" data-testid="xor-b" @click="xorB = flip(xorB)">
            <span>INPUT B</span><strong>{{ xorB }}</strong><small>{{ xorB ? 'ON' : 'OFF' }}</small>
          </button>
        </div>

        <div class="compare-readout">
          <div :class="{ active: orOutput }"><span>OR / 或</span><i aria-hidden="true" /><output data-testid="or-compare-output">{{ orOutput }}</output><small>至少一个为 1</small></div>
          <div :class="{ active: xorOutput }"><span>XOR / 异或</span><i aria-hidden="true" /><output data-testid="xor-output">{{ xorOutput }}</output><small>恰好一个为 1</small></div>
        </div>

        <table class="truth-table">
          <caption>异或门真值表</caption>
          <thead><tr><th>A</th><th>B</th><th>A ⊕ B</th></tr></thead>
          <tbody>
            <tr v-for="row in xorTruthTable" :key="`${row.inputA}-${row.inputB}`" :class="{ active: row.inputA === xorA && row.inputB === xorB }">
              <td>{{ row.inputA }}</td><td>{{ row.inputB }}</td><td>{{ row.output }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <LogicGateSymbol type="xor" :input-a="xorA" :input-b="xorB" :output="xorOutput" />
    </div>
  </section>

  <section class="section-block half-section" aria-labelledby="half-title">
    <header class="section-heading">
      <div><span>EXPERIMENT 02</span><h3 id="half-title">半加器：一次加入两个二进制位</h3></div>
      <p>和的最低位服从 XOR，向左产生的进位服从 AND。</p>
    </header>

    <div class="sum-cases" aria-label="一位二进制加法的四种组合">
      <div v-for="item in [{a:0,b:0,r:'00'},{a:0,b:1,r:'01'},{a:1,b:0,r:'01'},{a:1,b:1,r:'10'}]" :key="`${item.a}${item.b}`" :class="{ active: item.a === halfA && item.b === halfB }">
        <span>{{ item.a }} + {{ item.b }}</span><strong>= {{ item.r }}</strong>
      </div>
    </div>

    <div class="adder-lesson-grid">
      <div class="circuit-card">
        <div class="bit-controls" aria-label="半加器输入">
          <button type="button" :class="{ on: halfA }" :aria-pressed="halfA === 1" data-testid="half-a" @click="halfA = flip(halfA)"><span>A</span><strong>{{ halfA }}</strong><small>INPUT</small></button>
          <button type="button" :class="{ on: halfB }" :aria-pressed="halfB === 1" data-testid="half-b" @click="halfB = flip(halfB)"><span>B</span><strong>{{ halfB }}</strong><small>INPUT</small></button>
        </div>

        <div class="half-flow">
          <div :class="{ active: halfResult.sum }">
            <span>个位线路</span><strong>XOR：A ⊕ B</strong><small>两个输入不同时点亮</small>
            <i class="path-arrow" aria-hidden="true">→</i>
            <span class="mini-result-lamp" :class="{ on: halfResult.sum }"><i /><b>S={{ halfResult.sum }}</b></span>
          </div>
          <div :class="{ active: halfResult.carry }">
            <span>进位线路</span><strong>AND：A · B</strong><small>两个输入都是 1 才点亮</small>
            <i class="path-arrow" aria-hidden="true">→</i>
            <span class="mini-result-lamp" :class="{ on: halfResult.carry }"><i /><b>CO={{ halfResult.carry }}</b></span>
          </div>
        </div>

        <div class="place-value-explainer">
          <div class="place-label"><span>结果是两位二进制数</span><strong>{{ halfResult.carry }}{{ halfResult.sum }}<sub>2</sub></strong></div>
          <div class="place-lamps">
            <div :class="{ on: halfResult.carry }"><span>左灯 · 二位</span><i /><output data-testid="half-carry">{{ halfResult.carry }}</output><small>亮起贡献 2</small></div>
            <div :class="{ on: halfResult.sum }"><span>右灯 · 个位</span><i /><output data-testid="half-sum">{{ halfResult.sum }}</output><small>亮起贡献 1</small></div>
          </div>
          <p>左灯 {{ halfResult.carry }} × 2 + 右灯 {{ halfResult.sum }} × 1 = <strong>{{ halfDecimalValue }}</strong></p>
        </div>
        <p class="equation">{{ halfA }} + {{ halfB }} = {{ halfDecimalValue }}<sub>10</sub> = {{ halfResult.carry }}{{ halfResult.sum }}<sub>2</sub></p>
      </div>

      <div class="symbol-stack">
        <AdderBlockSymbol kind="half" :input-a="halfA" :input-b="halfB" :sum="halfResult.sum" :carry-out="halfResult.carry" />
      </div>
    </div>
  </section>

  <section class="section-block full-section" aria-labelledby="full-title">
    <header class="section-heading">
      <div><span>EXPERIMENT 03</span><h3 id="full-title">全加器：把上一位的进位也算进去</h3></div>
      <p>两个半加器依次工作，再用一个 OR 合并两条可能的进位。</p>
    </header>

    <div class="single-full-intro">
      <div class="intro-copy">
        <span>ONE FULL ADDER / 单个全加器</span>
        <strong>一个全加器一次只负责二进制加法中的一列</strong>
        <p>它接收当前列的 A、B，以及右边一列送来的 CI；输出留在本列的 S，以及交给左边的 CO。</p>
      </div>
      <div class="full-adder-contract" aria-label="全加器输入输出定义">
        <div><span>三个输入</span><b>A</b><b>B</b><b>CI</b></div>
        <strong>FULL<br />ADDER</strong>
        <div><span>两个输出</span><b>S</b><b>CO</b></div>
      </div>
      <p><b>本章接下来的关键：</b>复制这个完全相同的盒子，并把一个盒子的 CO 接到左边盒子的 CI。</p>
    </div>

    <div class="adder-lesson-grid">
      <div class="circuit-card">
        <div class="bit-controls three" aria-label="全加器输入">
          <button type="button" :class="{ on: fullA }" :aria-pressed="fullA === 1" data-testid="full-a" @click="toggleFullInput('a')"><span>A</span><strong>{{ fullA }}</strong><small>INPUT</small></button>
          <button type="button" :class="{ on: fullB }" :aria-pressed="fullB === 1" data-testid="full-b" @click="toggleFullInput('b')"><span>B</span><strong>{{ fullB }}</strong><small>INPUT</small></button>
          <button type="button" :class="{ on: fullCarryIn }" :aria-pressed="fullCarryIn === 1" data-testid="full-ci" @click="toggleFullInput('carry')"><span>CI</span><strong>{{ fullCarryIn }}</strong><small>CARRY IN</small></button>
        </div>

        <div class="full-flow" aria-live="polite">
          <div :class="{ active: activeFullStage === 1, powered: fullResult.firstSum || fullResult.firstCarry }">
            <span>第 1 步 · 先加 A 与 B</span><strong>半加器 1</strong><small>{{ fullA }} + {{ fullB }} = C1 P = {{ fullResult.firstCarry }}{{ fullResult.firstSum }}</small>
            <span class="step-lamps"><i :class="{ on: fullResult.firstCarry }" /><b>C1={{ fullResult.firstCarry }}</b><i :class="{ on: fullResult.firstSum }" /><b>P={{ fullResult.firstSum }}</b></span>
          </div>
          <b aria-hidden="true">→</b>
          <div :class="{ active: activeFullStage === 2, powered: fullResult.sum || fullResult.secondCarry }">
            <span>第 2 步 · 再把 CI 加进来</span><strong>半加器 2</strong><small>P {{ fullResult.firstSum }} + CI {{ fullCarryIn }} = C2 S = {{ fullResult.secondCarry }}{{ fullResult.sum }}</small>
            <span class="step-lamps"><i :class="{ on: fullResult.secondCarry }" /><b>C2={{ fullResult.secondCarry }}</b><i :class="{ on: fullResult.sum }" /><b>S={{ fullResult.sum }}</b></span>
          </div>
          <b aria-hidden="true">→</b>
          <div :class="{ active: activeFullStage === 3, powered: fullResult.carryOut }">
            <span>第 3 步 · 合并两次进位</span><strong>OR / 或门</strong><small>C1 {{ fullResult.firstCarry }} 或 C2 {{ fullResult.secondCarry }} → CO {{ fullResult.carryOut }}</small>
            <span class="step-lamps one"><i :class="{ on: fullResult.carryOut }" /><b>CO={{ fullResult.carryOut }}</b></span>
          </div>
        </div>

        <div class="place-value-explainer full-place">
          <div class="place-label"><span>最终仍然只有两盏结果灯</span><strong>{{ fullResult.carryOut }}{{ fullResult.sum }}<sub>2</sub></strong></div>
          <div class="place-lamps">
            <div :class="{ on: fullResult.carryOut }"><span>CO · 二位</span><i /><output data-testid="full-carry">{{ fullResult.carryOut }}</output><small>亮起贡献 2</small></div>
            <div :class="{ on: fullResult.sum }"><span>S · 个位</span><i /><output data-testid="full-sum">{{ fullResult.sum }}</output><small>亮起贡献 1</small></div>
          </div>
          <p>{{ fullResult.carryOut }} × 2 + {{ fullResult.sum }} × 1 = <strong>{{ fullInputCount }}</strong>，正好等于三盏输入灯中亮灯的数量。</p>
        </div>
        <p class="equation">{{ fullA }} + {{ fullB }} + {{ fullCarryIn }} = 2 × {{ fullResult.carryOut }} + {{ fullResult.sum }}</p>
        <aside class="carry-insight"><span>为什么最后用 OR？</span><p>C1 和 C2 不会同时为 1：第一次已经进位时，中间和 P 就会变成 0，第二次便不可能再进位。因此只需问“哪一路产生过进位”。</p></aside>
      </div>

      <div class="symbol-stack">
        <AdderBlockSymbol kind="full" :input-a="fullA" :input-b="fullB" :carry-in="fullCarryIn" :sum="fullResult.sum" :carry-out="fullResult.carryOut" />
        <table class="truth-table compact">
          <caption>全加器真值表</caption>
          <thead><tr><th>A</th><th>B</th><th>CI</th><th>CO</th><th>S</th></tr></thead>
          <tbody>
            <tr v-for="row in fullTruthTable" :key="`${row.inputA}-${row.inputB}-${row.carryIn}`" :class="{ active: row.inputA === fullA && row.inputB === fullB && row.carryIn === fullCarryIn }">
              <td>{{ row.inputA }}</td><td>{{ row.inputB }}</td><td>{{ row.carryIn }}</td><td>{{ row.carryOut }}</td><td>{{ row.sum }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<style scoped>
.section-block {
  padding: 30px 24px;
  border-bottom: 1px solid #354238;
}

.half-section { background: #0a0f0c; }
.full-section { background: #090d0b; }

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 22px;
}

.section-heading div > span {
  color: #657368;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: .14em;
}

.section-heading h3 {
  margin-top: 8px;
  color: #d7d0b9;
  font: 700 19px/1.2 var(--font-cn);
  letter-spacing: .05em;
}

.section-heading p {
  max-width: 470px;
  color: #6c786e;
  font: 400 11px/1.65 var(--font-cn);
  text-align: right;
}

.xor-layout,
.adder-lesson-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.xor-console,
.circuit-card,
.symbol-stack {
  min-width: 0;
  border: 1px solid #3c4a40;
  background: #0b100d;
  box-shadow: 4px 4px 0 #050705;
}

.bit-controls {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  padding: 12px;
}

.bit-controls.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }

.bit-controls button {
  min-height: 68px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 5px 10px;
  padding: 10px 12px;
  color: #68756b;
  border: 1px solid #38463d;
  background: #090e0b;
  text-align: left;
}

.bit-controls button:hover,
.bit-controls button:focus-visible { border-color: #876a39; outline: none; }

.bit-controls span,
.bit-controls small {
  font: 700 8px/1 var(--font-mono);
  letter-spacing: .1em;
}

.bit-controls strong {
  grid-row: 1 / 3;
  grid-column: 2;
  color: #8a968d;
  font: 800 25px/1 var(--font-mono);
}

.bit-controls small { color: #4f5d53; }

.bit-controls button.on {
  color: #e0aa50;
  border-color: #987139;
  background: #1b170d;
  box-shadow: inset 0 -3px #cb8e38;
}

.bit-controls button.on strong { color: #efbd5f; }

.compare-readout,
.dual-output {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 9px;
  padding: 0 12px 12px;
}

.compare-readout > div,
.dual-output > div {
  min-height: 91px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 5px 10px;
  padding: 11px;
  color: #66736a;
  border: 1px solid #37443b;
  background: #090e0b;
}

.compare-readout span,
.dual-output span { font: 700 9px/1 var(--font-mono); }
.compare-readout small { color: #536057; font: 600 9px/1.4 var(--font-cn); }

.compare-readout i,
.dual-output i {
  grid-row: 1 / 3;
  grid-column: 2;
  width: 27px;
  height: 27px;
  border: 4px solid #46534a;
  border-radius: 50%;
  background: #263129;
}

.compare-readout output,
.dual-output output {
  color: #7d8a80;
  font: 800 18px/1 var(--font-mono);
}

.compare-readout > div.active,
.dual-output > div.on { color: #e3af54; border-color: #9a733a; }

.compare-readout > div.active i,
.dual-output > div.on i {
  border-color: #e8b75d;
  background: #ffe18c;
  box-shadow: 0 0 19px rgba(255, 216, 122, .65);
}

.compare-readout > div.active output,
.dual-output > div.on output { color: #efbd60; }

.truth-table {
  width: calc(100% - 24px);
  margin: 0 12px 12px;
  border-collapse: collapse;
  color: #748178;
  font: 700 10px/1 var(--font-mono);
  text-align: center;
}

.truth-table caption {
  padding: 9px;
  color: #59675d;
  font-size: 8px;
  letter-spacing: .12em;
  text-align: left;
}

.truth-table th,
.truth-table td { height: 31px; border: 1px solid #303c33; }
.truth-table th { color: #9ca79e; background: #101611; }
.truth-table tr.active { color: #1b1408; background: #d19941; }

.mini-result-lamp > i,
.step-lamps > i {
  width: 22px;
  height: 22px;
  border: 3px solid #47544b;
  border-radius: 50%;
  background: #263129;
}

.mini-result-lamp.on > i,
.step-lamps > i.on { border-color: #e8b55b; background: #ffe08a; box-shadow: 0 0 15px rgba(255, 216, 119, .65); }

.sum-cases {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
  margin-bottom: 15px;
}

.sum-cases div {
  min-height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  color: #68756b;
  border: 1px solid #354239;
  background: #0a0f0c;
  font: 700 11px/1 var(--font-mono);
}

.sum-cases div.active { color: #1e1608; border-color: #e1aa50; background: #cf943d; }

.half-flow {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  padding: 0 12px 12px;
}

.half-flow div,
.full-flow div {
  display: grid;
  gap: 7px;
  padding: 12px;
  color: #647168;
  border: 1px solid #36433a;
  background: #090e0b;
}

.half-flow span,
.half-flow small,
.full-flow span,
.full-flow small { font: 700 8px/1 var(--font-mono); }
.half-flow strong,
.full-flow strong { color: #bbbda9; font: 700 12px/1 var(--font-mono); }
.half-flow div.active,
.full-flow div.powered { border-color: #87683a; background: #17140d; }
.half-flow div.active strong,
.full-flow div.powered strong { color: #ddb05a; }

.half-flow > div {
  grid-template-columns: 1fr auto auto;
  align-items: center;
}

.half-flow > div > span:first-child,
.half-flow > div > strong,
.half-flow > div > small { grid-column: 1; }

.path-arrow {
  grid-row: 1 / 4;
  grid-column: 2;
  color: #8d6836;
  font: 800 16px/1 var(--font-mono);
  font-style: normal;
}

.mini-result-lamp {
  grid-row: 1 / 4;
  grid-column: 3;
  display: grid;
  justify-items: center;
  gap: 5px;
}

.mini-result-lamp b { color: #89968d; font: 800 9px/1 var(--font-mono); }
.mini-result-lamp.on b { color: #e9b65c; }

.place-value-explainer {
  margin: 0 12px 12px;
  padding: 12px;
  border: 1px solid #465447;
  background: #0c120e;
}

.place-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 9px;
}

.place-label span { color: #6d7a70; font: 600 9px/1.4 var(--font-cn); }
.place-label strong { color: #dcb05b; font: 800 20px/1 var(--font-mono); }

.place-lamps {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.place-lamps > div {
  min-height: 107px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 5px 10px;
  padding: 11px;
  color: #647168;
  border: 1px solid #354239;
  background: #090e0b;
}

.place-lamps span { font: 700 9px/1 var(--font-cn); }
.place-lamps > div > i { grid-row: 1 / 3; grid-column: 2; width: 38px; height: 38px; border: 5px solid #46534a; border-radius: 50%; background: #252f28; }
.place-lamps output { color: #7c8980; font: 800 20px/1 var(--font-mono); }
.place-lamps small { color: #536057; font: 600 8px/1 var(--font-cn); }
.place-lamps > div.on { color: #e2ae54; border-color: #906c39; background: #17140d; }
.place-lamps > div.on > i { border-color: #e9b75d; background: #ffe18d; box-shadow: 0 0 22px rgba(255, 217, 122, .66); }
.place-lamps > div.on output { color: #efbd60; }
.place-value-explainer > p { margin-top: 9px; color: #748178; font: 600 9px/1.5 var(--font-cn); text-align: center; }
.place-value-explainer > p strong { color: #9fbd96; font: 800 13px/1 var(--font-mono); }

.equation {
  margin: 0 12px 12px;
  padding: 12px;
  color: #9fbd96;
  border: 1px solid #405047;
  background: #08100a;
  font: 800 16px/1.4 var(--font-mono);
  text-align: center;
}

.symbol-stack { display: grid; align-content: start; gap: 10px; padding: 10px; }

.full-flow {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  align-items: center;
  gap: 7px;
  padding: 0 12px 12px;
}

.full-flow > b { color: #876536; font: 800 15px/1 var(--font-mono); }
.full-flow div.active { outline: 2px solid #e1ab4e; outline-offset: 2px; box-shadow: 0 0 16px rgba(216, 157, 63, .25); }
.truth-table.compact { width: 100%; margin: 0; }

.single-full-intro {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  align-items: stretch;
  gap: 12px;
  margin-bottom: 15px;
  padding: 13px;
  border: 1px solid #3c4a40;
  background: #0b100d;
}

.intro-copy {
  display: grid;
  align-content: center;
  gap: 9px;
  padding: 13px;
}

.intro-copy span { color: #d19a43; font: 800 8px/1 var(--font-mono); letter-spacing: .12em; }
.intro-copy strong { color: #d0c5a4; font: 700 14px/1.5 var(--font-cn); }
.intro-copy p { color: #6c796f; font: 600 10px/1.65 var(--font-cn); }

.full-adder-contract {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 11px;
  padding: 13px;
  border: 1px solid #4a584e;
  background: #080d0a;
}

.full-adder-contract > div { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
.full-adder-contract > div:last-child { grid-template-columns: repeat(2, 1fr); }
.full-adder-contract span { grid-column: 1 / -1; color: #66746a; font: 700 7px/1 var(--font-cn); text-align: center; }
.full-adder-contract b { min-height: 35px; display: grid; place-items: center; color: #c8b886; border: 1px solid #4b584f; background: #111712; font: 800 9px/1 var(--font-mono); }
.full-adder-contract > strong { min-width: 110px; min-height: 76px; display: grid; place-items: center; color: #e0ad51; border: 2px solid #93703b; background: #19160e; font: 800 10px/1.35 var(--font-mono); text-align: center; }
.single-full-intro > p { grid-column: 1 / -1; margin: 0; padding: 10px 12px; color: #748178; border-left: 3px solid #d09840; background: #101510; font: 600 9px/1.55 var(--font-cn); }
.single-full-intro > p b { color: #d9a34a; }

.step-lamps {
  display: grid;
  grid-template-columns: auto auto auto auto;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
}

.step-lamps.one { grid-template-columns: auto auto; }
.step-lamps b { color: #7b887f; font: 700 8px/1 var(--font-mono); }
.step-lamps > i.on + b { color: #e6b45c; }

.full-place { margin-top: 0; }

.carry-insight {
  margin: 0 12px 12px;
  padding: 12px;
  border: 1px dashed #52604f;
  background: #0c120e;
}

.carry-insight span { color: #d3ad63; font: 700 9px/1 var(--font-cn); }
.carry-insight p { margin-top: 6px; color: #718077; font: 400 9px/1.65 var(--font-cn); }

@media (max-width: 1050px) {
  .xor-layout,
  .adder-lesson-grid { grid-template-columns: 1fr; }
}

@media (max-width: 760px) {
  .section-block { padding: 25px 13px; }
  .section-heading { align-items: flex-start; flex-direction: column; }
  .section-heading p { text-align: left; }
  .sum-cases { grid-template-columns: repeat(2, 1fr); }
  .full-flow { grid-template-columns: 1fr; }
  .full-flow > b { transform: rotate(90deg); text-align: center; }
  .single-full-intro { grid-template-columns: 1fr; }
  .single-full-intro > p { grid-column: 1; }
}

@media (max-width: 520px) {
  .bit-controls.three { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .full-flow div.active { box-shadow: none; }
}
</style>
