<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  evaluateGate,
  gateDefinitions,
  getTruthTable,
  type BinaryState,
  type GateType,
  type TruthTableRow,
} from '../../lib/logicGates'
import LogicCircuitDiagram from './LogicCircuitDiagram.vue'
import LogicGateSymbol from './LogicGateSymbol.vue'

type ViewMode = 'circuit' | 'symbol'

const gateOrder: GateType[] = ['and', 'or', 'buffer', 'not']

function flip(value: BinaryState): BinaryState {
  return value === 1 ? 0 : 1
}

const andA = ref<BinaryState>(0)
const andB = ref<BinaryState>(0)
const orA = ref<BinaryState>(0)
const orB = ref<BinaryState>(0)
const andOutput = computed(() => evaluateGate('and', andA.value, andB.value))
const orOutput = computed(() => evaluateGate('or', orA.value, orB.value))

const bufferA = ref<BinaryState>(0)
const notA = ref<BinaryState>(0)
const bufferOutput = computed(() => evaluateGate('buffer', bufferA.value))
const notOutput = computed(() => evaluateGate('not', notA.value))

const workGate = ref<GateType>('and')
const workA = ref<BinaryState>(0)
const workB = ref<BinaryState>(0)
const workView = ref<ViewMode>('circuit')
const workDefinition = computed(() => gateDefinitions[workGate.value])
const workOutput = computed(() => evaluateGate(workGate.value, workA.value, workB.value))
const workTruthTable = computed(() => getTruthTable(workGate.value))

function setWorkGate(type: GateType) {
  workGate.value = type
  workView.value = 'circuit'
}

function isActiveTruthRow(row: TruthTableRow): boolean {
  if (row.inputA !== workA.value) return false
  return workDefinition.value.arity === 1 || row.inputB === workB.value
}

const liveEquation = computed(() => {
  switch (workGate.value) {
    case 'and':
      return `Y = ${workA.value} · ${workB.value} = ${workOutput.value}`
    case 'or':
      return `Y = ${workA.value} + ${workB.value} = ${workOutput.value}`
    case 'buffer':
      return `Y = ${workA.value} = ${workOutput.value}`
    case 'not':
      return `Y = ¬${workA.value} = ${workOutput.value}`
  }
})

interface PracticeTask {
  requiredGate: GateType
  targetOutput: BinaryState
  instruction: string
  hint: string
  success: string
  initialGate: GateType
  initialA: BinaryState
  initialB: BinaryState
}

const practiceTasks: PracticeTask[] = [
  {
    requiredGate: 'and',
    targetOutput: 1,
    instruction: '选择与门，让输出灯泡亮起来。',
    hint: '串联通路不能有任何一个断点。',
    success: '与门只有在 A=1、B=1 时输出 1。',
    initialGate: 'or',
    initialA: 0,
    initialB: 0,
  },
  {
    requiredGate: 'or',
    targetOutput: 0,
    instruction: '选择或门，让输出灯泡完全熄灭。',
    hint: '两条并联支路都不能通过电流。',
    success: '或门只有在 A=0、B=0 时输出 0。',
    initialGate: 'and',
    initialA: 1,
    initialB: 1,
  },
  {
    requiredGate: 'not',
    targetOutput: 1,
    instruction: '选择反向器，让输出变成 1。',
    hint: '反向器会把输入状态翻转。',
    success: '反向器收到 0，会输出相反的 1。',
    initialGate: 'buffer',
    initialA: 1,
    initialB: 0,
  },
  {
    requiredGate: 'buffer',
    targetOutput: 1,
    instruction: '选择缓冲器，把输入 1 传到输出端。',
    hint: '缓冲器不会改变输入值。',
    success: '缓冲器原样传递输入：A=1，所以 Y=1。',
    initialGate: 'not',
    initialA: 0,
    initialB: 0,
  },
]

const practiceIndex = ref(0)
const practiceGate = ref<GateType>(practiceTasks[0]!.initialGate)
const practiceA = ref<BinaryState>(practiceTasks[0]!.initialA)
const practiceB = ref<BinaryState>(practiceTasks[0]!.initialB)
const practiceComplete = ref(false)
const practiceTask = computed(() => practiceTasks[practiceIndex.value]!)
const practiceDefinition = computed(() => gateDefinitions[practiceGate.value])
const practiceOutput = computed(() =>
  evaluateGate(practiceGate.value, practiceA.value, practiceB.value),
)
const practiceSolved = computed(
  () =>
    !practiceComplete.value &&
    practiceGate.value === practiceTask.value.requiredGate &&
    practiceOutput.value === practiceTask.value.targetOutput,
)

function loadPractice(index: number) {
  const task = practiceTasks[index]!
  practiceIndex.value = index
  practiceGate.value = task.initialGate
  practiceA.value = task.initialA
  practiceB.value = task.initialB
}

function nextPractice() {
  if (practiceIndex.value === practiceTasks.length - 1) {
    practiceComplete.value = true
    return
  }
  loadPractice(practiceIndex.value + 1)
}

function restartPractice() {
  practiceComplete.value = false
  loadPractice(0)
}
</script>

<template>
  <section class="logic-lab" aria-labelledby="logic-lab-title">
    <header class="lab-bar">
      <div class="lab-title">
        <span class="lab-led" aria-hidden="true" />
        <h2 id="logic-lab-title">LOGIC_GATE / 逻辑门实验台</h2>
      </div>
      <div class="system-readout">
        <span>INPUT</span><strong>0 / 1</strong><span>OUTPUT</span><strong>Y</strong>
      </div>
    </header>

    <section class="section-block" aria-labelledby="switch-circuit-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 01</span><h3 id="switch-circuit-title">先别管符号：让电流亲自选择道路</h3></div>
        <p>串联要求每个开关都闭合；并联只需要找到一条完整道路。</p>
      </header>

      <div class="lesson-grid two-columns">
        <article class="lesson-card" data-testid="and-card">
          <header class="card-title">
            <div><span>01-A / SERIES</span><h4>串联开关 → 与门</h4></div>
            <output data-testid="and-output">Y={{ andOutput }}</output>
          </header>
          <LogicCircuitDiagram type="and" :input-a="andA" :input-b="andB" />
          <div class="input-controls" aria-label="与门输入开关">
            <button
              type="button"
              :class="{ on: andA === 1 }"
              :aria-pressed="andA === 1"
              data-testid="and-a"
              @click="andA = flip(andA)"
            ><span>INPUT A</span><strong>{{ andA }}</strong><small>{{ andA ? '接通' : '断开' }}</small></button>
            <button
              type="button"
              :class="{ on: andB === 1 }"
              :aria-pressed="andB === 1"
              data-testid="and-b"
              @click="andB = flip(andB)"
            ><span>INPUT B</span><strong>{{ andB }}</strong><small>{{ andB ? '接通' : '断开' }}</small></button>
          </div>
          <p class="rule-copy" aria-live="polite">
            <strong>{{ andOutput ? '完整通路：灯泡点亮。' : '通路仍有断点：灯泡熄灭。' }}</strong>
            两个开关都接通，电流才能通过。
          </p>
        </article>

        <article class="lesson-card" data-testid="or-card">
          <header class="card-title">
            <div><span>01-B / PARALLEL</span><h4>并联开关 → 或门</h4></div>
            <output data-testid="or-output">Y={{ orOutput }}</output>
          </header>
          <LogicCircuitDiagram type="or" :input-a="orA" :input-b="orB" />
          <div class="input-controls" aria-label="或门输入开关">
            <button
              type="button"
              :class="{ on: orA === 1 }"
              :aria-pressed="orA === 1"
              data-testid="or-a"
              @click="orA = flip(orA)"
            ><span>INPUT A</span><strong>{{ orA }}</strong><small>{{ orA ? '接通' : '断开' }}</small></button>
            <button
              type="button"
              :class="{ on: orB === 1 }"
              :aria-pressed="orB === 1"
              data-testid="or-b"
              @click="orB = flip(orB)"
            ><span>INPUT B</span><strong>{{ orB }}</strong><small>{{ orB ? '接通' : '断开' }}</small></button>
          </div>
          <p class="rule-copy" aria-live="polite">
            <strong>{{ orOutput ? '至少一条通路完整：灯泡点亮。' : '两条支路都断开：灯泡熄灭。' }}</strong>
            任何一个开关接通，电流都有路可走。
          </p>
        </article>
      </div>

      <aside class="discovery-strip">
        <span>DISCOVERY</span>
        <strong>我们先观察到亮灭规律，再给这两条规律起名：与（AND）和或（OR）。</strong>
      </aside>
    </section>

    <section class="section-block relay-section" aria-labelledby="relay-gate-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 02</span><h3 id="relay-gate-title">一只继电器，也能成为逻辑门</h3></div>
        <p>输入电路只控制线圈；机械触点再控制一条彼此隔离的输出电路。</p>
      </header>

      <div class="lesson-grid two-columns">
        <article class="lesson-card relay-card" data-testid="buffer-card">
          <header class="card-title">
            <div><span>02-A / NORMALLY OPEN</span><h4>常开触点 → 缓冲器</h4></div>
            <output data-testid="buffer-output">Y={{ bufferOutput }}</output>
          </header>
          <LogicCircuitDiagram type="buffer" :input-a="bufferA" />
          <div class="input-controls single" aria-label="缓冲器输入开关">
            <button
              type="button"
              :class="{ on: bufferA === 1 }"
              :aria-pressed="bufferA === 1"
              data-testid="buffer-a"
              @click="bufferA = flip(bufferA)"
            ><span>COIL INPUT A</span><strong>{{ bufferA }}</strong><small>{{ bufferA ? '吸合' : '释放' }}</small></button>
            <div class="formula-card"><span>RULE</span><strong>Y = A</strong><small>输入原样传递</small></div>
          </div>
          <p class="rule-copy"><strong>缓冲器不改变 0/1。</strong>它能隔离两侧电路，并用另一组电源重新建立信号。</p>
        </article>

        <article class="lesson-card relay-card" data-testid="not-card">
          <header class="card-title">
            <div><span>02-B / NORMALLY CLOSED</span><h4>常闭触点 → 反向器</h4></div>
            <output data-testid="not-output">Y={{ notOutput }}</output>
          </header>
          <LogicCircuitDiagram type="not" :input-a="notA" />
          <div class="input-controls single" aria-label="反向器输入开关">
            <button
              type="button"
              :class="{ on: notA === 1 }"
              :aria-pressed="notA === 1"
              data-testid="not-a"
              @click="notA = flip(notA)"
            ><span>COIL INPUT A</span><strong>{{ notA }}</strong><small>{{ notA ? '吸合' : '释放' }}</small></button>
            <div class="formula-card"><span>RULE</span><strong>Y = ¬A</strong><small>输入状态反转</small></div>
          </div>
          <p class="rule-copy"><strong>小圆圈以后就代表“反过来”。</strong>输入接通时常闭触点反而打开，输出从 1 变成 0。</p>
        </article>
      </div>
    </section>

    <section class="section-block workbench-section" aria-labelledby="workbench-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 03</span><h3 id="workbench-title">把电路压缩成一个符号</h3></div>
        <p>符号不是另一种机器，而是把已经理解的电路规律画得更简洁。</p>
      </header>

      <div class="gate-selector" aria-label="选择逻辑门">
        <button
          v-for="type in gateOrder"
          :key="type"
          type="button"
          :class="{ active: workGate === type }"
          :aria-pressed="workGate === type"
          :data-testid="`work-gate-${type}`"
          @click="setWorkGate(type)"
        >
          <span>{{ gateDefinitions[type].englishName }}</span>
          <strong>{{ gateDefinitions[type].name }}</strong>
          <small>{{ gateDefinitions[type].arity }} INPUT</small>
        </button>
      </div>

      <div class="workbench-grid">
        <div class="work-display">
          <div class="view-tabs" role="group" aria-label="切换电路和逻辑符号视图">
            <button
              type="button"
              :class="{ active: workView === 'circuit' }"
              data-testid="view-circuit"
              @click="workView = 'circuit'"
            >实际电路</button>
            <button
              type="button"
              :class="{ active: workView === 'symbol' }"
              data-testid="view-symbol"
              @click="workView = 'symbol'"
            >逻辑符号</button>
          </div>

          <LogicCircuitDiagram
            v-if="workView === 'circuit'"
            :type="workGate"
            :input-a="workA"
            :input-b="workB"
          />
          <LogicGateSymbol
            v-else
            :type="workGate"
            :input-a="workA"
            :input-b="workB"
            :output="workOutput"
          />

          <div class="work-inputs">
            <button
              type="button"
              :class="{ on: workA === 1 }"
              :aria-pressed="workA === 1"
              data-testid="work-a"
              @click="workA = flip(workA)"
            ><span>A</span><strong>{{ workA }}</strong><small>{{ workA ? 'ON' : 'OFF' }}</small></button>
            <button
              v-if="workDefinition.arity === 2"
              type="button"
              :class="{ on: workB === 1 }"
              :aria-pressed="workB === 1"
              data-testid="work-b"
              @click="workB = flip(workB)"
            ><span>B</span><strong>{{ workB }}</strong><small>{{ workB ? 'ON' : 'OFF' }}</small></button>
            <div class="output-meter" :class="{ on: workOutput === 1 }">
              <span>OUTPUT Y</span>
              <i aria-hidden="true" />
              <output data-testid="work-output">{{ workOutput }}</output>
            </div>
          </div>
        </div>

        <aside class="truth-panel">
          <header>
            <span>TRUTH TABLE</span>
            <strong>{{ workDefinition.englishName }} / {{ workDefinition.name }}</strong>
          </header>
          <table>
            <caption class="sr-only">{{ workDefinition.name }}真值表</caption>
            <thead><tr><th>A</th><th v-if="workDefinition.arity === 2">B</th><th>Y</th></tr></thead>
            <tbody>
              <tr
                v-for="row in workTruthTable"
                :key="`${row.inputA}-${row.inputB ?? 'x'}`"
                :class="{ active: isActiveTruthRow(row) }"
                :data-testid="isActiveTruthRow(row) ? 'active-truth-row' : undefined"
              >
                <td>{{ row.inputA }}</td>
                <td v-if="workDefinition.arity === 2">{{ row.inputB }}</td>
                <td><strong>{{ row.output }}</strong></td>
              </tr>
            </tbody>
          </table>
          <div class="expression-panel" aria-live="polite">
            <span>BOOLEAN EXPRESSION</span>
            <strong>{{ workDefinition.expression }}</strong>
            <output>{{ liveEquation }}</output>
          </div>
          <p>{{ workDefinition.rule }}</p>
        </aside>
      </div>

      <aside class="notation-note">
        <span>SYMBOL NOTE</span>
        <p><strong>“·”表示与，“+”表示或，</strong>它们在这里不是普通算术。反向器输出端的小圆圈表示取反。</p>
      </aside>
    </section>

    <section class="section-block practice-section" aria-labelledby="logic-practice-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 04</span><h3 id="logic-practice-title">让灯泡服从指定规则</h3></div>
        <p>选择正确的逻辑门，再切换输入。错误不会扣分，每一步都可以继续试。</p>
      </header>

      <div v-if="!practiceComplete" class="practice-console">
        <div class="mission-card">
          <span>MISSION {{ String(practiceIndex + 1).padStart(2, '0') }} / 04</span>
          <strong>{{ practiceTask.instruction }}</strong>
          <p>{{ practiceTask.hint }}</p>
          <div class="target-readout">TARGET OUTPUT <b>Y={{ practiceTask.targetOutput }}</b></div>
        </div>

        <div class="practice-controls">
          <div class="practice-gates" aria-label="练习逻辑门选择">
            <button
              v-for="type in gateOrder"
              :key="type"
              type="button"
              :class="{ active: practiceGate === type }"
              :disabled="practiceSolved"
              :aria-pressed="practiceGate === type"
              :data-testid="`practice-gate-${type}`"
              @click="practiceGate = type"
            >{{ gateDefinitions[type].englishName }}</button>
          </div>
          <div class="practice-switches">
            <button
              type="button"
              :class="{ on: practiceA === 1 }"
              :disabled="practiceSolved"
              :aria-pressed="practiceA === 1"
              data-testid="practice-a"
              @click="practiceA = flip(practiceA)"
            ><span>A</span><strong>{{ practiceA }}</strong></button>
            <button
              v-if="practiceDefinition.arity === 2"
              type="button"
              :class="{ on: practiceB === 1 }"
              :disabled="practiceSolved"
              :aria-pressed="practiceB === 1"
              data-testid="practice-b"
              @click="practiceB = flip(practiceB)"
            ><span>B</span><strong>{{ practiceB }}</strong></button>
            <div class="practice-arrow" aria-hidden="true">→</div>
            <div class="practice-output" :class="{ on: practiceOutput === 1 }">
              <span>Y</span><strong data-testid="practice-output">{{ practiceOutput }}</strong>
            </div>
          </div>
        </div>

        <div class="practice-feedback" :class="{ solved: practiceSolved }" aria-live="polite">
          <template v-if="practiceSolved">
            <div><span>✓ CIRCUIT MATCH</span><strong>{{ practiceTask.success }}</strong></div>
            <button type="button" data-testid="practice-next" @click="nextPractice">
              {{ practiceIndex === practiceTasks.length - 1 ? '完成本章练习' : '下一题' }}
            </button>
          </template>
          <template v-else>
            <span>当前：{{ gateDefinitions[practiceGate].name }}，Y={{ practiceOutput }}。继续调整门和输入。</span>
          </template>
        </div>
      </div>

      <div v-else class="completion-panel" data-testid="practice-complete">
        <span>TRAINING COMPLETE</span>
        <strong>四种基本规则已经接入你的逻辑工具箱。</strong>
        <p>你已经能从实体电路、继电器、逻辑符号和真值表四个角度读懂同一个逻辑门。</p>
        <button type="button" @click="restartPractice">重新练习</button>
      </div>
    </section>

    <footer class="chapter-bridge">
      <span class="bridge-icon" aria-hidden="true">Σ</span>
      <div>
        <strong>逻辑门已经会判断，下一步让它开始计算</strong>
        <p>把与门、或门和反向器连接起来，就能处理第三章学过的二进制位，并制造半加器与全加器。</p>
      </div>
      <span class="next-chapter">NEXT // BINARY ADDER</span>
    </footer>
  </section>
</template>

<style scoped>
.logic-lab {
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
.system-readout {
  display: flex;
  align-items: center;
}

.lab-title { gap: 10px; }

.lab-led {
  width: 9px;
  height: 9px;
  border: 1px solid #85a07f;
  background: #78a26f;
  box-shadow: 0 0 10px rgba(120, 162, 111, 0.55);
}

.lab-title h2,
.system-readout {
  font: 700 10px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.lab-title h2 { color: #bdc8bc; }

.system-readout {
  gap: 8px;
  color: #5d6c62;
}

.system-readout strong {
  padding: 5px 7px;
  color: #d8a54e;
  border: 1px solid #67512f;
  background: #17140d;
}

.section-block {
  padding: 30px 24px;
  border-bottom: 1px solid #354238;
}

.relay-section { background: #0a0f0c; }
.workbench-section { background: #090c0a; }
.practice-section { background: #0b0f0c; }

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 22px;
}

.section-heading div > span,
.card-title span,
.discovery-strip span,
.notation-note > span,
.mission-card > span,
.completion-panel > span {
  color: #657368;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.14em;
}

.section-heading h3 {
  margin-top: 8px;
  color: #d7d0b9;
  font: 700 19px/1.2 var(--font-cn);
  letter-spacing: 0.05em;
}

.section-heading p {
  max-width: 460px;
  color: #6c786e;
  font: 400 11px/1.65 var(--font-cn);
  text-align: right;
}

.lesson-grid {
  display: grid;
  gap: 18px;
}

.two-columns { grid-template-columns: repeat(2, minmax(0, 1fr)); }

.lesson-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid #3d4b41;
  background: #0c110e;
  box-shadow: 4px 4px 0 #050705;
}

.card-title {
  min-height: 66px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 15px;
  border-bottom: 1px solid #303c34;
  background: #101611;
}

.card-title h4 {
  margin-top: 7px;
  color: #d1c8ad;
  font: 700 14px/1.2 var(--font-cn);
}

.card-title output {
  min-width: 50px;
  padding: 9px;
  color: #a8b3a9;
  border: 1px solid #435147;
  background: #090d0a;
  font: 800 14px/1 var(--font-mono);
  text-align: center;
}

.input-controls {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  padding: 12px;
}

.input-controls button,
.formula-card {
  min-height: 70px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 5px 12px;
  padding: 10px 12px;
  color: #78857b;
  border: 1px solid #3b493f;
  background: #0b100d;
  text-align: left;
}

.input-controls button:hover,
.input-controls button:focus-visible {
  color: #e0bd74;
  border-color: #8e703e;
  outline: none;
}

.input-controls button span,
.formula-card span {
  font: 700 8px/1 var(--font-mono);
  letter-spacing: 0.1em;
}

.input-controls button strong,
.formula-card strong {
  grid-row: 1 / 3;
  grid-column: 2;
  color: #8b978e;
  font: 800 26px/1 var(--font-mono);
}

.input-controls button small,
.formula-card small {
  color: #56635a;
  font: 600 9px/1 var(--font-cn);
}

.input-controls button.on {
  color: #edc26e;
  border-color: #a3793b;
  background: #1c180e;
  box-shadow: inset 0 -3px #d1933d;
}

.input-controls button.on strong { color: #f3c66e; }

.formula-card {
  border-style: dashed;
  cursor: default;
}

.formula-card strong {
  color: #c7b685;
  font-size: 18px;
}

.rule-copy {
  min-height: 66px;
  padding: 13px 15px;
  color: #6d796f;
  border-top: 1px solid #2f3a32;
  font: 400 10px/1.65 var(--font-cn);
}

.rule-copy strong {
  display: block;
  color: #c9b985;
}

.discovery-strip,
.notation-note {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 18px;
  margin-top: 18px;
  padding: 16px 18px;
  border: 1px dashed #4a594e;
  background: #0c120e;
}

.discovery-strip strong {
  color: #aebaaE;
  font: 600 11px/1.6 var(--font-cn);
}

.gate-selector {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
  margin-bottom: 15px;
}

.gate-selector button {
  min-height: 70px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-content: center;
  gap: 6px 12px;
  padding: 10px 13px;
  color: #647168;
  border: 1px solid #39473d;
  background: #0b100d;
  text-align: left;
}

.gate-selector button:hover,
.gate-selector button:focus-visible {
  border-color: #82683a;
  outline: none;
}

.gate-selector button span,
.gate-selector button small {
  font: 700 8px/1 var(--font-mono);
  letter-spacing: 0.1em;
}

.gate-selector button strong {
  color: #aeb8ae;
  font: 700 13px/1 var(--font-cn);
}

.gate-selector button small {
  grid-row: 1 / 3;
  grid-column: 2;
  align-self: center;
  color: #465349;
}

.gate-selector button.active {
  color: #e1ad55;
  border-color: #9b753b;
  background: #1a170e;
  box-shadow: inset 0 -3px #d0943e;
}

.workbench-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(250px, 0.55fr);
  gap: 15px;
}

.work-display,
.truth-panel {
  min-width: 0;
  border: 1px solid #3d4b41;
  background: #0b100d;
  box-shadow: 4px 4px 0 #050705;
}

.view-tabs {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  padding: 7px;
  border-bottom: 1px solid #334037;
}

.view-tabs button {
  min-height: 36px;
  color: #657269;
  border: 1px solid transparent;
  background: #0a0e0b;
  font: 700 9px/1 var(--font-cn);
}

.view-tabs button.active {
  color: #e0b966;
  border-color: #725a33;
  background: #17140d;
}

.work-inputs {
  display: grid;
  grid-template-columns: repeat(2, minmax(95px, 0.6fr)) minmax(150px, 1fr);
  gap: 8px;
  padding: 12px;
}

.work-inputs > button,
.output-meter {
  min-height: 74px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 5px 10px;
  padding: 10px 12px;
  color: #6a776d;
  border: 1px solid #39463d;
  background: #0a0f0c;
}

.work-inputs > button:hover,
.work-inputs > button:focus-visible {
  border-color: #896b3b;
  outline: none;
}

.work-inputs span,
.output-meter span {
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.1em;
}

.work-inputs strong,
.output-meter output {
  grid-row: 1 / 3;
  grid-column: 2;
  justify-self: end;
  color: #89958c;
  font: 800 27px/1 var(--font-mono);
}

.work-inputs small { color: #4f5d53; font: 700 8px/1 var(--font-mono); }

.work-inputs > button.on {
  color: #d9a348;
  border-color: #99723a;
  background: #19160d;
}

.work-inputs > button.on strong { color: #eaba60; }

.output-meter {
  grid-template-columns: auto auto 1fr;
}

.output-meter i {
  width: 19px;
  height: 19px;
  border: 3px solid #49564d;
  border-radius: 50%;
  background: #263029;
}

.output-meter output { grid-column: 3; }

.output-meter.on {
  color: #e0b257;
  border-color: #9b7337;
}

.output-meter.on i {
  border-color: #edbd63;
  background: #ffe08a;
  box-shadow: 0 0 17px rgba(255, 211, 113, 0.72);
}

.output-meter.on output { color: #f0c267; }

.truth-panel { padding: 15px; }

.truth-panel header {
  display: grid;
  gap: 7px;
  padding-bottom: 13px;
  border-bottom: 1px solid #303c33;
}

.truth-panel header span,
.expression-panel span {
  color: #59675d;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: 0.14em;
}

.truth-panel header strong {
  color: #c5b98f;
  font: 700 12px/1 var(--font-cn);
}

table {
  width: 100%;
  margin-top: 12px;
  border-collapse: collapse;
  color: #768379;
  font: 700 12px/1 var(--font-mono);
  text-align: center;
}

th,
td {
  height: 36px;
  border: 1px solid #303c33;
}

th { color: #9ca79e; background: #101611; }

tbody tr.active {
  color: #1d1609;
  background: #d29840;
  box-shadow: inset 3px 0 #ffe09a;
}

tbody tr.active td { border-color: #e5b65b; }

.expression-panel {
  display: grid;
  gap: 8px;
  margin-top: 13px;
  padding: 13px;
  border: 1px solid #4a513f;
  background: #10140e;
}

.expression-panel strong {
  color: #e0bd70;
  font: 800 20px/1 var(--font-mono);
}

.expression-panel output {
  color: #91b08a;
  font: 700 13px/1 var(--font-mono);
}

.truth-panel > p {
  margin-top: 13px;
  color: #6d796f;
  font: 400 10px/1.6 var(--font-cn);
}

.notation-note p {
  color: #758178;
  font: 400 10px/1.65 var(--font-cn);
}

.notation-note p strong { color: #cbb67e; }

.practice-console {
  display: grid;
  grid-template-columns: minmax(220px, 0.58fr) minmax(420px, 1.42fr);
  gap: 15px;
}

.mission-card,
.practice-controls {
  border: 1px solid #3d4a40;
  background: #0b100d;
  box-shadow: 4px 4px 0 #050705;
}

.mission-card {
  display: grid;
  align-content: center;
  gap: 12px;
  padding: 19px;
}

.mission-card > strong {
  color: #d5c7a3;
  font: 700 16px/1.5 var(--font-cn);
}

.mission-card p {
  color: #68756b;
  font: 400 10px/1.6 var(--font-cn);
}

.target-readout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px;
  color: #59675d;
  border: 1px dashed #4a584e;
  font: 700 8px/1 var(--font-mono);
}

.target-readout b { color: #e5b259; font-size: 16px; }

.practice-controls { padding: 14px; }

.practice-gates {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.practice-gates button {
  min-height: 38px;
  color: #667269;
  border: 1px solid #38453c;
  background: #0a0f0c;
  font: 700 9px/1 var(--font-mono);
}

.practice-gates button.active {
  color: #191308;
  border-color: #e0aa4f;
  background: #cf933b;
}

.practice-gates button:disabled,
.practice-switches button:disabled { cursor: default; }

.practice-switches {
  min-height: 108px;
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: 9px;
  margin-top: 10px;
}

.practice-switches button,
.practice-output {
  min-width: 82px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 7px;
  color: #68756b;
  border: 1px solid #39463d;
  background: #090e0b;
}

.practice-switches button span,
.practice-output span {
  font: 700 9px/1 var(--font-mono);
}

.practice-switches button strong,
.practice-output strong {
  font: 800 27px/1 var(--font-mono);
}

.practice-switches button.on,
.practice-output.on {
  color: #ebba5c;
  border-color: #9f7739;
  background: #1b170d;
  box-shadow: inset 0 -3px #ce9038;
}

.practice-arrow {
  display: grid;
  place-items: center;
  color: #986f36;
  font: 800 24px/1 var(--font-mono);
}

.practice-output {
  min-width: 100px;
  border-width: 2px;
}

.practice-feedback {
  min-height: 61px;
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 15px;
  color: #68756c;
  border: 1px solid #354239;
  background: #0a0f0c;
  font: 600 10px/1.55 var(--font-cn);
}

.practice-feedback.solved {
  border-color: #78906d;
  box-shadow: inset 4px 0 #79996e;
}

.practice-feedback div { display: grid; gap: 6px; }

.practice-feedback div span {
  color: #91bb86;
  font: 800 9px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.practice-feedback div strong { color: #bdc8ba; }

.practice-feedback button,
.completion-panel button {
  min-height: 39px;
  padding: 0 14px;
  color: #1c1508;
  border: 1px solid #e3b159;
  background: #d3973e;
  font: 700 9px/1 var(--font-cn);
  box-shadow: 3px 3px 0 #050705;
}

.completion-panel {
  min-height: 260px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 14px;
  padding: 28px;
  border: 1px solid #63775e;
  background:
    radial-gradient(circle at 50% 50%, rgba(113, 149, 103, 0.13), transparent 55%),
    #0b110d;
  text-align: center;
}

.completion-panel > strong {
  color: #d8c99f;
  font: 700 20px/1.4 var(--font-cn);
}

.completion-panel p {
  max-width: 590px;
  color: #758178;
  font: 400 11px/1.7 var(--font-cn);
}

.chapter-bridge {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 15px;
  padding: 23px 24px;
  color: #758178;
  background: #10130f;
}

.bridge-icon {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  color: #d2a04c;
  border: 1px solid #826538;
  font: 800 16px/1 var(--font-mono);
}

.chapter-bridge strong {
  color: #c1baa5;
  font: 700 11px/1 var(--font-cn);
}

.chapter-bridge p {
  margin-top: 6px;
  font: 400 11px/1.65 var(--font-cn);
}

.next-chapter {
  color: #5e6a61;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.1em;
}

@media (max-width: 1180px) {
  .two-columns,
  .workbench-grid {
    grid-template-columns: 1fr;
  }

  .relay-card :deep(.relay-circuit) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 850px) {
  .practice-console { grid-template-columns: 1fr; }
  .practice-feedback { grid-column: auto; }
}

@media (max-width: 720px) {
  .lab-bar,
  .section-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .lab-bar { padding: 13px 14px; }

  .section-block { padding: 25px 13px; }

  .section-heading p { text-align: left; }

  .gate-selector { grid-template-columns: repeat(2, 1fr); }

  .work-inputs { grid-template-columns: repeat(2, 1fr); }
  .output-meter { grid-column: 1 / -1; }

  .practice-gates { grid-template-columns: repeat(2, 1fr); }
  .practice-switches { min-height: 90px; }
  .practice-switches button { min-width: 64px; }

  .discovery-strip,
  .notation-note { grid-template-columns: 1fr; }

  .practice-feedback {
    align-items: stretch;
    flex-direction: column;
  }

  .chapter-bridge {
    grid-template-columns: auto 1fr;
    padding: 18px 14px;
  }

  .next-chapter { grid-column: 1 / -1; }
}

@media (max-width: 520px) {
  .input-controls { grid-template-columns: 1fr; }
  .relay-card :deep(.relay-circuit) { grid-template-columns: 1fr; }
  .system-readout { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  * { scroll-behavior: auto; }
}
</style>
