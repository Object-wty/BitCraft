<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BinaryState } from '../../lib/logicGates'
import { fullSubtract, halfSubtract } from '../../lib/subtractor'
import SubtractorBlockSymbol from './SubtractorBlockSymbol.vue'

function flip(value: BinaryState): BinaryState {
  return value === 1 ? 0 : 1
}

const oneBitCases = [
  { inputA: 0 as BinaryState, inputB: 0 as BinaryState, label: '0 − 0' },
  { inputA: 1 as BinaryState, inputB: 0 as BinaryState, label: '1 − 0' },
  { inputA: 1 as BinaryState, inputB: 1 as BinaryState, label: '1 − 1' },
  { inputA: 0 as BinaryState, inputB: 1 as BinaryState, label: '0 − 1' },
]

const borrowA = ref<BinaryState>(0)
const borrowB = ref<BinaryState>(1)
const borrowResult = computed(() => halfSubtract(borrowA.value, borrowB.value))
const availableUnits = computed(() => borrowA.value + borrowResult.value.borrow * 2)

const halfA = ref<BinaryState>(0)
const halfB = ref<BinaryState>(1)
const halfResult = computed(() => halfSubtract(halfA.value, halfB.value))
const notHalfA = computed<BinaryState>(() => halfA.value === 1 ? 0 : 1)

const halfTruthTable = oneBitCases.map(({ inputA, inputB }) => ({
  inputA,
  inputB,
  ...halfSubtract(inputA, inputB),
}))

const fullA = ref<BinaryState>(0)
const fullB = ref<BinaryState>(0)
const fullBorrowIn = ref<BinaryState>(1)
const fullResult = computed(() => (
  fullSubtract(fullA.value, fullB.value, fullBorrowIn.value)
))

const fullTruthTable = computed(() => {
  const bits: BinaryState[] = [0, 1]
  return bits.flatMap((inputA) =>
    bits.flatMap((inputB) =>
      bits.map((borrowIn) => ({
        inputA,
        inputB,
        borrowIn,
        ...fullSubtract(inputA, inputB, borrowIn),
      })),
    ),
  )
})

function selectBorrowCase(inputA: BinaryState, inputB: BinaryState) {
  borrowA.value = inputA
  borrowB.value = inputB
}
</script>

<template>
  <section class="section-block borrow-section" aria-labelledby="borrow-title">
    <header class="section-heading">
      <div><span>EXPERIMENT 01</span><h3 id="borrow-title">二进制借位：0 − 1 怎么办？</h3></div>
      <p>二进制没有神秘规则：当前列不够减，就向左边借一个更高位；它来到当前列后正好值 2。</p>
    </header>

    <div class="case-selector" aria-label="四种一位减法">
      <button
        v-for="item in oneBitCases"
        :key="item.label"
        type="button"
        :class="{ active: item.inputA === borrowA && item.inputB === borrowB }"
        :aria-pressed="item.inputA === borrowA && item.inputB === borrowB"
        @click="selectBorrowCase(item.inputA, item.inputB)"
      >
        <span>{{ item.label }}</span>
        <strong>D={{ halfSubtract(item.inputA, item.inputB).difference }}</strong>
        <small>BO={{ halfSubtract(item.inputA, item.inputB).borrow }}</small>
      </button>
    </div>

    <div class="borrow-workbench">
      <div class="unit-story">
        <header><span>CURRENT COLUMN</span><strong>当前列的单位灯</strong></header>
        <div class="story-flow">
          <div class="story-step">
            <span>原来拥有</span>
            <div class="unit-lamps">
              <i :class="{ on: borrowA === 1 }" />
              <i class="ghost" />
            </div>
            <strong>A={{ borrowA }}</strong>
          </div>
          <b aria-hidden="true">＋</b>
          <div class="story-step borrowed" :class="{ active: borrowResult.borrow === 1 }">
            <span>向左借 1</span>
            <div class="unit-lamps">
              <i :class="{ on: borrowResult.borrow === 1 }" />
              <i :class="{ on: borrowResult.borrow === 1 }" />
            </div>
            <strong>{{ borrowResult.borrow ? '得到 10₂，也就是 2' : '不需要借位' }}</strong>
          </div>
          <b aria-hidden="true">−</b>
          <div class="story-step">
            <span>拿走</span>
            <div class="unit-lamps">
              <i class="remove" :class="{ on: borrowB === 1 }" />
              <i class="ghost" />
            </div>
            <strong>B={{ borrowB }}</strong>
          </div>
          <b aria-hidden="true">＝</b>
          <div class="story-step result" :class="{ active: borrowResult.difference === 1 }">
            <span>本列剩下</span>
            <div class="unit-lamps">
              <i :class="{ on: borrowResult.difference === 1 }" />
              <i class="ghost" />
            </div>
            <strong>D={{ borrowResult.difference }}</strong>
          </div>
        </div>
      </div>

      <aside class="borrow-equation" aria-live="polite" data-testid="borrow-equation">
        <span>LIVE BORROW EQUATION</span>
        <strong>{{ borrowA }} + 2 × {{ borrowResult.borrow }} − {{ borrowB }} = {{ borrowResult.difference }}</strong>
        <p>{{ availableUnits }} 个单位 − {{ borrowB }} 个单位 = {{ borrowResult.difference }} 个单位</p>
        <div :class="{ active: borrowResult.borrow === 1 }">
          <i aria-hidden="true" />
          <b>BO={{ borrowResult.borrow }}</b>
          <small>{{ borrowResult.borrow ? '向左边发出借位请求' : '当前列足够，不用借位' }}</small>
        </div>
      </aside>
    </div>
  </section>

  <section class="section-block half-section" aria-labelledby="half-subtractor-title">
    <header class="section-heading">
      <div><span>EXPERIMENT 02</span><h3 id="half-subtractor-title">半减器：把一位减法装进盒子</h3></div>
      <p>差值由 XOR 判断两个输入是否不同；借位由 NOT 和 AND 判断是不是“手里没有，却要拿走一个”。</p>
    </header>

    <div class="lesson-grid">
      <div class="circuit-card">
        <div class="switch-bank" aria-label="半减器输入">
          <button type="button" :class="{ on: halfA }" :aria-pressed="halfA === 1" data-testid="half-sub-a" @click="halfA = flip(halfA)">
            <span>INPUT A</span><strong>{{ halfA }}</strong><small>被减数位</small>
          </button>
          <button type="button" :class="{ on: halfB }" :aria-pressed="halfB === 1" data-testid="half-sub-b" @click="halfB = flip(halfB)">
            <span>INPUT B</span><strong>{{ halfB }}</strong><small>减数位</small>
          </button>
        </div>

        <div class="gate-paths">
          <div :class="{ powered: halfResult.difference === 1 }">
            <span>差值线路</span>
            <strong>A ⊕ B</strong>
            <div class="logic-chain"><b>XOR</b><i>→</i><em>D={{ halfResult.difference }}</em></div>
            <small>输入不同时，D 为 1</small>
          </div>
          <div :class="{ powered: halfResult.borrow === 1 }">
            <span>借位线路</span>
            <strong>¬A · B</strong>
            <div class="logic-chain"><b>NOT A={{ notHalfA }}</b><i>→</i><b>AND B</b><i>→</i><em>BO={{ halfResult.borrow }}</em></div>
            <small>只有 A=0、B=1 才借位</small>
          </div>
        </div>

        <div class="output-lamps">
          <div :class="{ on: halfResult.difference === 1 }">
            <span>D / DIFFERENCE</span><i /><output data-testid="half-sub-difference">{{ halfResult.difference }}</output><small>本列留下的差</small>
          </div>
          <div :class="{ on: halfResult.borrow === 1 }">
            <span>BO / BORROW OUT</span><i /><output data-testid="half-sub-borrow">{{ halfResult.borrow }}</output><small>向左边借 1</small>
          </div>
        </div>

        <p class="live-equation">{{ halfA }} + 2 × {{ halfResult.borrow }} − {{ halfB }} = {{ halfResult.difference }}</p>
      </div>

      <div class="symbol-stack">
        <SubtractorBlockSymbol
          kind="half"
          :input-a="halfA"
          :input-b="halfB"
          :difference="halfResult.difference"
          :borrow-out="halfResult.borrow"
        />
        <table class="truth-table">
          <caption>HALF SUBTRACTOR / 半减器真值表</caption>
          <thead><tr><th>A</th><th>B</th><th>D</th><th>BO</th></tr></thead>
          <tbody>
            <tr
              v-for="row in halfTruthTable"
              :key="`${row.inputA}-${row.inputB}`"
              :class="{ active: row.inputA === halfA && row.inputB === halfB }"
            >
              <td>{{ row.inputA }}</td><td>{{ row.inputB }}</td><td>{{ row.difference }}</td><td>{{ row.borrow }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <aside class="definition-note"><strong>为什么叫“半”减器？</strong><p>它只会计算本列的 A−B，没有接口接收右边一列传来的借位 BI。要处理多位数字，还需要全减器。</p></aside>
  </section>

  <section class="section-block full-section" aria-labelledby="full-subtractor-title">
    <header class="section-heading">
      <div><span>EXPERIMENT 03</span><h3 id="full-subtractor-title">全减器：把右边的借位也减掉</h3></div>
      <p>全减器增加了 BI。它先做 A−B，再从中间结果减去 BI，最后合并两次可能出现的借位。</p>
    </header>

    <div class="full-intro">
      <div><span>ONE FULL SUBTRACTOR</span><strong>一个全减器只负责一列</strong><p>接收本列 A、B，以及右边低位送来的 BI；留下本列 D，并把 BO 交给左边高位。</p></div>
      <div class="adder-compare">
        <span>加法器</span><b>FA0.CO → FA1.CI</b>
        <i aria-hidden="true">⇄</i>
        <span>减法器</span><b>FS0.BO → FS1.BI</b>
      </div>
    </div>

    <div class="lesson-grid">
      <div class="circuit-card">
        <div class="switch-bank three" aria-label="全减器输入">
          <button type="button" :class="{ on: fullA }" :aria-pressed="fullA === 1" data-testid="full-sub-a" @click="fullA = flip(fullA)">
            <span>INPUT A</span><strong>{{ fullA }}</strong><small>本列拥有</small>
          </button>
          <button type="button" :class="{ on: fullB }" :aria-pressed="fullB === 1" data-testid="full-sub-b" @click="fullB = flip(fullB)">
            <span>INPUT B</span><strong>{{ fullB }}</strong><small>本列减去</small>
          </button>
          <button type="button" :class="{ on: fullBorrowIn }" :aria-pressed="fullBorrowIn === 1" data-testid="full-sub-bi" @click="fullBorrowIn = flip(fullBorrowIn)">
            <span>BORROW IN</span><strong>{{ fullBorrowIn }}</strong><small>右边还要借走</small>
          </button>
        </div>

        <div class="full-flow" aria-live="polite">
          <div :class="{ powered: fullResult.firstDifference || fullResult.firstBorrow }">
            <span>第 1 步</span><strong>半减器 1：A − B</strong>
            <small>{{ fullA }} − {{ fullB }} → P={{ fullResult.firstDifference }}，B1={{ fullResult.firstBorrow }}</small>
          </div>
          <i aria-hidden="true">→</i>
          <div :class="{ powered: fullResult.difference || fullResult.secondBorrow }">
            <span>第 2 步</span><strong>半减器 2：P − BI</strong>
            <small>{{ fullResult.firstDifference }} − {{ fullBorrowIn }} → D={{ fullResult.difference }}，B2={{ fullResult.secondBorrow }}</small>
          </div>
          <i aria-hidden="true">→</i>
          <div :class="{ powered: fullResult.borrowOut }">
            <span>第 3 步</span><strong>OR：合并借位</strong>
            <small>B1 {{ fullResult.firstBorrow }} 或 B2 {{ fullResult.secondBorrow }} → BO={{ fullResult.borrowOut }}</small>
          </div>
        </div>

        <div class="output-lamps">
          <div :class="{ on: fullResult.difference === 1 }">
            <span>D / DIFFERENCE</span><i /><output data-testid="full-sub-difference">{{ fullResult.difference }}</output><small>本列结果</small>
          </div>
          <div :class="{ on: fullResult.borrowOut === 1 }">
            <span>BO / BORROW OUT</span><i /><output data-testid="full-sub-borrow">{{ fullResult.borrowOut }}</output><small>交给左边的 BI</small>
          </div>
        </div>

        <div class="full-equation" data-testid="full-sub-equation">
          <span>本列守恒式</span>
          <strong>{{ fullA }} + 2 × {{ fullResult.borrowOut }} − {{ fullB }} − {{ fullBorrowIn }} = {{ fullResult.difference }}</strong>
          <p v-if="fullA === 0 && fullB === 0 && fullBorrowIn === 1">只有 BI=1 也需要借位：借来的 2 减去 BI 的 1，本列正好留下 D=1。</p>
          <p v-else>BO=1 表示从左边借来的一个高位，在本列价值为 2。</p>
        </div>
      </div>

      <div class="symbol-stack">
        <SubtractorBlockSymbol
          kind="full"
          :input-a="fullA"
          :input-b="fullB"
          :borrow-in="fullBorrowIn"
          :difference="fullResult.difference"
          :borrow-out="fullResult.borrowOut"
        />
        <table class="truth-table compact">
          <caption>FULL SUBTRACTOR / 全减器真值表</caption>
          <thead><tr><th>A</th><th>B</th><th>BI</th><th>D</th><th>BO</th></tr></thead>
          <tbody>
            <tr
              v-for="row in fullTruthTable"
              :key="`${row.inputA}-${row.inputB}-${row.borrowIn}`"
              :class="{ active: row.inputA === fullA && row.inputB === fullB && row.borrowIn === fullBorrowIn }"
            >
              <td>{{ row.inputA }}</td><td>{{ row.inputB }}</td><td>{{ row.borrowIn }}</td><td>{{ row.difference }}</td><td>{{ row.borrowOut }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<style scoped>
.section-block { padding: 30px 24px; border-bottom: 1px solid #354238; }
.borrow-section { background: #0a0f0c; }
.half-section { background: #090d0b; }
.full-section { background: #0a0f0c; }

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 22px;
}

.section-heading div > span,
.unit-story header span,
.borrow-equation > span,
.full-intro span {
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
  max-width: 500px;
  color: #6c786e;
  font: 400 11px/1.65 var(--font-cn);
  text-align: right;
}

.case-selector {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 14px;
}

.case-selector button {
  min-height: 70px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 7px 12px;
  padding: 11px;
  color: #6d7a70;
  border: 1px solid #38463d;
  background: #090e0b;
  text-align: left;
}

.case-selector button:hover,
.case-selector button:focus-visible {
  color: #dcaa53;
  border-color: #916d38;
  outline: none;
}

.case-selector span { font: 800 15px/1 var(--font-mono); }
.case-selector strong,
.case-selector small { font: 700 8px/1 var(--font-mono); }
.case-selector small { grid-column: 2; color: #59665d; }
.case-selector button.active {
  color: #241908;
  border-color: #dfa94e;
  background: #cb923c;
  box-shadow: inset 0 -4px #f0bc5c;
}
.case-selector button.active small { color: #4d3512; }

.borrow-workbench,
.lesson-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(280px, .75fr);
  gap: 14px;
}

.unit-story,
.borrow-equation,
.circuit-card,
.symbol-stack,
.full-intro {
  min-width: 0;
  border: 1px solid #3c4a40;
  background: #0b100d;
  box-shadow: 4px 4px 0 #050705;
}

.unit-story header {
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 14px;
  border-bottom: 1px solid #334037;
  background: #101611;
}
.unit-story header strong { color: #bfc3b4; font: 700 10px/1 var(--font-cn); }

.story-flow {
  min-height: 195px;
  display: grid;
  grid-template-columns: repeat(7, auto);
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 18px;
}
.story-flow > b { color: #9f763b; font: 800 20px/1 var(--font-mono); }
.story-step {
  min-width: 112px;
  display: grid;
  place-items: center;
  gap: 11px;
  padding: 13px 10px;
  color: #6c796f;
  border: 1px solid #354239;
  background: #090e0b;
  text-align: center;
}
.story-step > span,
.story-step > strong { font: 700 8px/1.4 var(--font-cn); }
.story-step.active { color: #e1ae55; border-color: #916c38; background: #17140d; }
.unit-lamps { display: flex; gap: 7px; }
.unit-lamps i {
  width: 29px;
  height: 29px;
  border: 4px solid #46534a;
  border-radius: 50%;
  background: #263129;
}
.unit-lamps i.on {
  border-color: #e8b55b;
  background: #ffe08a;
  box-shadow: 0 0 16px rgba(255, 216, 119, .6);
}
.unit-lamps i.remove.on {
  border-color: #b66a59;
  background: #e59477;
  box-shadow: 0 0 14px rgba(218, 117, 88, .45);
}
.unit-lamps i.ghost { opacity: .16; }

.borrow-equation {
  display: grid;
  align-content: center;
  gap: 14px;
  padding: 18px;
}
.borrow-equation > strong {
  color: #ddb05a;
  font: 800 clamp(18px, 2vw, 25px)/1.2 var(--font-mono);
}
.borrow-equation > p { color: #7c8a80; font: 600 10px/1.5 var(--font-cn); }
.borrow-equation > div {
  display: grid;
  grid-template-columns: auto auto 1fr;
  align-items: center;
  gap: 10px;
  padding: 11px;
  color: #68756c;
  border: 1px solid #37443b;
  background: #090e0b;
}
.borrow-equation > div i {
  width: 20px;
  height: 20px;
  border: 3px solid #4a574e;
  border-radius: 50%;
  background: #273129;
}
.borrow-equation > div b { font: 800 11px/1 var(--font-mono); }
.borrow-equation > div small { font: 600 9px/1.4 var(--font-cn); }
.borrow-equation > div.active { color: #e2ae52; border-color: #886638; }
.borrow-equation > div.active i { border-color: #e8b55b; background: #ffe08a; box-shadow: 0 0 13px rgba(255, 216, 119, .6); }

.switch-bank {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  padding: 12px;
}
.switch-bank.three { grid-template-columns: repeat(3, 1fr); }
.switch-bank button {
  min-height: 72px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 6px 10px;
  padding: 11px;
  color: #68756b;
  border: 1px solid #38463d;
  background: #090e0b;
  text-align: left;
}
.switch-bank button:hover,
.switch-bank button:focus-visible { border-color: #916d38; outline: none; }
.switch-bank span,
.switch-bank small { font: 700 8px/1 var(--font-mono); }
.switch-bank strong {
  grid-row: 1 / 3;
  grid-column: 2;
  color: #8a968d;
  font: 800 25px/1 var(--font-mono);
}
.switch-bank small { color: #526057; }
.switch-bank button.on {
  color: #e0aa50;
  border-color: #987139;
  background: #1b170d;
  box-shadow: inset 0 -3px #cb8e38;
}
.switch-bank button.on strong { color: #efbd5f; }

.gate-paths {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  padding: 0 12px 12px;
}
.gate-paths > div {
  display: grid;
  gap: 8px;
  padding: 12px;
  color: #657269;
  border: 1px solid #354239;
  background: #090e0b;
}
.gate-paths span,
.gate-paths small { font: 600 8px/1.4 var(--font-cn); }
.gate-paths strong { color: #c2c4b2; font: 800 16px/1 var(--font-mono); }
.gate-paths > div.powered { color: #d9a64e; border-color: #806138; background: #17140d; }
.logic-chain { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
.logic-chain b,
.logic-chain em {
  padding: 5px 6px;
  border: 1px solid #465349;
  font: 700 7px/1 var(--font-mono);
  font-style: normal;
}
.logic-chain i { color: #956d36; font: 800 9px/1 var(--font-mono); font-style: normal; }
.gate-paths > div.powered .logic-chain em { color: #241908; border-color: #dfa950; background: #d19941; }

.output-lamps {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  padding: 0 12px 12px;
}
.output-lamps > div {
  min-height: 93px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 5px 10px;
  padding: 11px;
  color: #66736a;
  border: 1px solid #37443b;
  background: #090e0b;
}
.output-lamps span,
.output-lamps small { font: 700 8px/1.35 var(--font-mono); }
.output-lamps small { color: #526057; }
.output-lamps i {
  grid-row: 1 / 3;
  grid-column: 2;
  width: 31px;
  height: 31px;
  border: 4px solid #46534a;
  border-radius: 50%;
  background: #263129;
}
.output-lamps output { color: #7d8a80; font: 800 18px/1 var(--font-mono); }
.output-lamps > div.on { color: #e3af54; border-color: #9a733a; }
.output-lamps > div.on i { border-color: #e8b75d; background: #ffe18c; box-shadow: 0 0 19px rgba(255, 216, 122, .65); }
.output-lamps > div.on output { color: #efbd60; }

.live-equation,
.full-equation {
  margin: 0 12px 12px;
  padding: 13px;
  color: #d5a44e;
  border: 1px solid #675431;
  background: #14130d;
  font: 800 17px/1.2 var(--font-mono);
  text-align: center;
}

.truth-table {
  width: calc(100% - 24px);
  margin: 12px;
  border-collapse: collapse;
  color: #748178;
  font: 700 10px/1 var(--font-mono);
  text-align: center;
}
.truth-table caption { padding: 9px; color: #59675d; font-size: 8px; letter-spacing: .12em; text-align: left; }
.truth-table th,
.truth-table td { height: 30px; border: 1px solid #303c33; }
.truth-table th { color: #9ca79e; background: #101611; }
.truth-table tr.active { color: #1b1408; background: #d19941; }
.truth-table.compact { font-size: 9px; }
.truth-table.compact th,
.truth-table.compact td { height: 25px; }

.definition-note {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 13px;
  margin-top: 14px;
  padding: 13px 15px;
  color: #748179;
  border-left: 3px solid #a1763a;
  background: #101510;
  font: 600 10px/1.6 var(--font-cn);
}
.definition-note strong { color: #dda84e; }

.full-intro {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 18px;
  margin-bottom: 14px;
  padding: 15px;
}
.full-intro > div:first-child { display: grid; gap: 8px; }
.full-intro > div:first-child strong { color: #d1c7a7; font: 700 14px/1.3 var(--font-cn); }
.full-intro p { color: #758279; font: 600 10px/1.55 var(--font-cn); }
.adder-compare {
  display: grid;
  grid-template-columns: auto auto;
  gap: 7px 10px;
  padding: 11px;
  color: #718078;
  border: 1px solid #3b493f;
  background: #090e0b;
}
.adder-compare span { font-size: 8px; }
.adder-compare b { color: #d9a54c; font: 800 9px/1 var(--font-mono); }
.adder-compare i { display: none; }

.full-flow {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  align-items: stretch;
  gap: 7px;
  padding: 0 12px 12px;
}
.full-flow > div {
  display: grid;
  align-content: center;
  gap: 7px;
  padding: 11px;
  color: #637068;
  border: 1px solid #354239;
  background: #090e0b;
}
.full-flow > i { align-self: center; color: #956d36; font: 800 15px/1 var(--font-mono); font-style: normal; }
.full-flow span,
.full-flow small { font: 700 8px/1.4 var(--font-cn); }
.full-flow strong { color: #bfc2af; font: 700 10px/1.3 var(--font-cn); }
.full-flow > div.powered { color: #d6a34c; border-color: #7e6036; background: #17140d; }

.full-equation { display: grid; gap: 8px; }
.full-equation span { color: #6e7a71; font: 700 8px/1 var(--font-cn); }
.full-equation strong { color: #d8aa52; font: 800 18px/1.2 var(--font-mono); }
.full-equation p { color: #89968b; font: 600 9px/1.55 var(--font-cn); }

@media (max-width: 1020px) {
  .borrow-workbench,
  .lesson-grid { grid-template-columns: 1fr; }
  .story-flow { grid-template-columns: repeat(4, minmax(100px, 1fr)); overflow-x: auto; }
  .story-flow > b { display: none; }
}

@media (max-width: 720px) {
  .section-block { padding: 25px 13px; }
  .section-heading { align-items: flex-start; flex-direction: column; }
  .section-heading p { text-align: left; }
  .case-selector { grid-template-columns: repeat(2, 1fr); }
  .switch-bank.three,
  .full-flow { grid-template-columns: 1fr; }
  .full-flow > i { transform: rotate(90deg); text-align: center; }
  .full-intro { grid-template-columns: 1fr; }
  .story-flow { justify-content: start; }
  .gate-paths { grid-template-columns: 1fr; }
}

@media (max-width: 480px) {
  .switch-bank,
  .output-lamps { grid-template-columns: 1fr; }
  .definition-note { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .unit-lamps i.on,
  .borrow-equation > div.active i,
  .output-lamps > div.on i { box-shadow: none; }
}
</style>

