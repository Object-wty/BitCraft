<script setup lang="ts">
import { computed, ref } from 'vue'
import LogicGateSymbol from '../logic/LogicGateSymbol.vue'
import { getTruthTable, type BinaryState } from '../../lib/logicGates'
import {
  createSRLatchState,
  deriveDInputs,
  feedbackStep,
  updateDLatch,
  updateSRLatch,
  type LatchValue,
} from '../../lib/memory'
import MomentaryButton from './MomentaryButton.vue'
import SRLatchDiagram from './SRLatchDiagram.vue'

function flip(value: BinaryState): BinaryState {
  return value === 1 ? 0 : 1
}

function displayBit(value: LatchValue): string {
  return value === null ? '?' : String(value)
}

const ordinaryInput = ref<BinaryState>(0)
const memorySetInput = ref<BinaryState>(0)
const memoryLamp = ref<BinaryState>(0)

function pressMemorySet() {
  memorySetInput.value = 1
  memoryLamp.value = 1
}

function releaseMemorySet() {
  memorySetInput.value = 0
}

const feedbackSet = ref<BinaryState>(0)
const feedbackConnected = ref(true)
const feedbackQ = ref<BinaryState>(0)
const feedbackInput = computed<BinaryState>(() => (
  feedbackConnected.value ? feedbackQ.value : 0
))

function recalculateFeedback() {
  feedbackQ.value = feedbackStep(
    feedbackQ.value,
    feedbackSet.value,
    feedbackConnected.value,
  )
}

function pressFeedbackSet() {
  feedbackSet.value = 1
  recalculateFeedback()
}

function releaseFeedbackSet() {
  feedbackSet.value = 0
  recalculateFeedback()
}

function breakFeedback() {
  feedbackConnected.value = false
  recalculateFeedback()
}

function restoreFeedback() {
  feedbackConnected.value = true
  recalculateFeedback()
}

const norTruthTable = getTruthTable('nor')
const srSet = ref<BinaryState>(0)
const srReset = ref<BinaryState>(0)
const srState = ref(createSRLatchState())

const srModeCopy = computed(() => ({
  hold: { title: '保持 HOLD', detail: 'S 和 R 都已松开，Q 继续保存上一次结果。' },
  set: { title: '置位 SET', detail: 'S=1 把 Q 写成 1；松开后反馈会继续维持它。' },
  reset: { title: '复位 RESET', detail: 'R=1 把 Q 清成 0；松开后反馈会继续维持它。' },
  invalid: { title: '禁止 INVALID', detail: '两个 NOR 都被强迫输出 0，因此 Q 与 Q̅ 不再互补。' },
  unsettled: { title: '结果未知 UNSETTLED', detail: '同时释放禁止输入后，真实电路由细微延迟决定结果；请重新 SET 或 RESET。' },
}[srState.value.mode]))

function applySRInputs() {
  srState.value = updateSRLatch(srState.value, srSet.value, srReset.value)
}

function pressSRSet() {
  srSet.value = 1
  applySRInputs()
}

function releaseSRSet() {
  srSet.value = 0
  applySRInputs()
}

function pressSRReset() {
  srReset.value = 1
  applySRInputs()
}

function releaseSRReset() {
  srReset.value = 0
  applySRInputs()
}

function pressInvalid() {
  srSet.value = 1
  srReset.value = 1
  applySRInputs()
}

function releaseInvalid() {
  srSet.value = 0
  srReset.value = 0
  applySRInputs()
}

function clearSR() {
  srSet.value = 0
  srReset.value = 0
  srState.value = createSRLatchState(0)
}

interface DHistoryEntry {
  id: number
  data: BinaryState
  write: BinaryState
  q: BinaryState
  action: string
}

const dData = ref<BinaryState>(0)
const dWrite = ref<BinaryState>(0)
const dQ = ref<BinaryState>(0)
let historyId = 1
const dHistory = ref<DHistoryEntry[]>([
  { id: historyId, data: 0, write: 0, q: 0, action: 'CLEAR：从确定的 0 开始' },
])
const dSignals = computed(() => deriveDInputs(dData.value, dWrite.value))

function recordDAction(action: string) {
  historyId += 1
  dHistory.value = [{
    id: historyId,
    data: dData.value,
    write: dWrite.value,
    q: dQ.value,
    action,
  }, ...dHistory.value].slice(0, 6)
}

function toggleDData() {
  dData.value = flip(dData.value)
  dQ.value = updateDLatch(dQ.value, dData.value, dWrite.value)
  recordDAction(dWrite.value
    ? `WRITE 打开：Q 立即跟随 D=${dData.value}`
    : `WRITE 关闭：D 变成 ${dData.value}，Q 仍保持 ${dQ.value}`)
}

function toggleDWrite() {
  dWrite.value = flip(dWrite.value)
  dQ.value = updateDLatch(dQ.value, dData.value, dWrite.value)
  recordDAction(dWrite.value
    ? `写入窗口打开：当前 D=${dData.value} 进入 Q`
    : `写入窗口关闭：Q=${dQ.value} 被保存`)
}

function clearD() {
  dData.value = 0
  dWrite.value = 0
  dQ.value = 0
  dHistory.value = []
  recordDAction('CLEAR：教学模拟器恢复到 Q=0')
}

const challengeData = ref<BinaryState>(0)
const challengeWrite = ref<BinaryState>(0)
const challengeQ = ref<BinaryState>(0)
const challengeStep = ref(0)
const challengeComplete = computed(() => challengeStep.value >= 3)

function checkChallenge() {
  if (
    challengeStep.value === 0
    && challengeData.value === 1
    && challengeWrite.value === 1
    && challengeQ.value === 1
  ) challengeStep.value = 1
  else if (
    challengeStep.value === 1
    && challengeData.value === 0
    && challengeWrite.value === 0
    && challengeQ.value === 1
  ) challengeStep.value = 2
  else if (
    challengeStep.value === 2
    && challengeData.value === 0
    && challengeWrite.value === 1
    && challengeQ.value === 0
  ) challengeStep.value = 3
}

function toggleChallengeData() {
  challengeData.value = flip(challengeData.value)
  challengeQ.value = updateDLatch(
    challengeQ.value,
    challengeData.value,
    challengeWrite.value,
  )
  checkChallenge()
}

function toggleChallengeWrite() {
  challengeWrite.value = flip(challengeWrite.value)
  challengeQ.value = updateDLatch(
    challengeQ.value,
    challengeData.value,
    challengeWrite.value,
  )
  checkChallenge()
}

function resetChallenge() {
  challengeData.value = 0
  challengeWrite.value = 0
  challengeQ.value = 0
  challengeStep.value = 0
}
</script>

<template>
  <section class="memory-lab" aria-labelledby="memory-lab-title">
    <header class="lab-bar">
      <div class="lab-title"><span class="lab-led" aria-hidden="true" /><h2 id="memory-lab-title">FEEDBACK_MEMORY / 一位记忆实验台</h2></div>
      <div class="bus-status"><span>STATE</span><strong>LOCAL</strong><span>MEMORY</span><strong>READY</strong></div>
    </header>

    <section class="section-block compare-section" aria-labelledby="compare-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 01</span><h3 id="compare-title">普通电路只知道“现在”</h3></div>
        <p>先不看复杂线路，只比较两个现象：普通灯跟随当前按钮，记忆灯保存过去按下 SET 的结果。</p>
      </header>

      <div class="memory-compare">
        <article class="compare-card">
          <header><span>COMBINATIONAL / 普通电路</span><strong>输入一消失，输出也消失</strong></header>
          <div class="lamp-stage">
            <span class="big-lamp" :class="{ on: ordinaryInput === 1 }"><i /></span>
            <div><span>CURRENT INPUT</span><strong>BUTTON={{ ordinaryInput }}</strong><small>灯泡 Y={{ ordinaryInput }}</small></div>
          </div>
          <MomentaryButton
            data-testid="ordinary-button"
            :active="ordinaryInput === 1"
            label="普通按钮"
            @press="ordinaryInput = 1"
            @release="ordinaryInput = 0"
          />
          <p>{{ ordinaryInput ? '按钮现在按着，所以灯亮。' : '按钮已经松开，所以灯灭；这里没有保存任何东西。' }}</p>
        </article>

        <article class="compare-card memory-card">
          <header><span>STATEFUL / 记忆电路</span><strong>输入消失，过去仍然留下</strong></header>
          <div class="lamp-stage">
            <span class="big-lamp" :class="{ on: memoryLamp === 1 }"><i /></span>
            <div><span>SAVED STATE</span><strong>SET={{ memorySetInput }}</strong><small>保存的 Q={{ memoryLamp }}</small></div>
          </div>
          <div class="dual-controls">
            <MomentaryButton
              data-testid="memory-set-button"
              :active="memorySetInput === 1"
              label="SET / 记住 1"
              @press="pressMemorySet"
              @release="releaseMemorySet"
            />
            <button type="button" class="clear-button" data-testid="memory-clear" @click="memoryLamp = 0"><span>CLEAR</span><strong>清除记忆</strong><small>Q 回到 0</small></button>
          </div>
          <p>{{ memoryLamp ? `SET 已经松开（SET=${memorySetInput}），但保存状态 Q 仍为 1。` : '现在 Q=0。按一下 SET，再松开观察灯泡。' }}</p>
        </article>
      </div>

      <aside class="concept-banner"><span>关键区别</span><strong>普通输出 = 当前输入</strong><i aria-hidden="true">→</i><strong>记忆输出 = 当前输入 + 过去状态</strong></aside>
    </section>

    <section class="section-block feedback-section" aria-labelledby="feedback-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 02</span><h3 id="feedback-title">第一条反馈线：让输出喂回输入</h3></div>
        <p>OR 门先被 SET 点亮；随后即使 SET 回到 0，Q 自己也会沿反馈线返回，继续让 OR 输出 1。</p>
      </header>

      <div class="feedback-workbench">
        <div class="feedback-circuit" role="img" :aria-label="`OR 反馈电路，SET ${feedbackSet}，反馈输入 ${feedbackInput}，输出 Q ${feedbackQ}`">
          <div class="input-node" :class="{ on: feedbackSet === 1 }"><span>SET</span><strong>{{ feedbackSet }}</strong></div>
          <span class="wire horizontal" :class="{ on: feedbackSet === 1 }" aria-hidden="true" />
          <div class="or-block" :class="{ on: feedbackQ === 1 }"><span>OR</span><small>SET 或 Q旧</small></div>
          <span class="wire output" :class="{ on: feedbackQ === 1 }" aria-hidden="true" />
          <div class="output-node" :class="{ on: feedbackQ === 1 }"><span>Q</span><i /><strong>{{ feedbackQ }}</strong></div>
          <div class="feedback-loop" :class="{ on: feedbackInput === 1, broken: !feedbackConnected }" aria-hidden="true"><i /><b>Q旧={{ feedbackInput }}</b></div>
          <span class="loop-status">{{ feedbackConnected ? 'FEEDBACK CONNECTED' : 'FEEDBACK CUT' }}</span>
        </div>

        <div class="feedback-console">
          <div class="feedback-equation" data-testid="feedback-equation">
            <span>NEXT STATE EQUATION</span>
            <strong>Q新 = SET {{ feedbackSet }} 或 Q旧 {{ feedbackInput }} = {{ feedbackQ }}</strong>
            <p v-if="feedbackQ && !feedbackSet">SET 已松开，但 Q旧=1 正沿反馈线维持自己。</p>
            <p v-else-if="feedbackQ">SET 脉冲正在把 Q 写成 1。</p>
            <p v-else>Q旧=0 且 SET=0，所以输出保持 0。</p>
          </div>
          <div class="dual-controls">
            <MomentaryButton
              data-testid="feedback-set"
              :active="feedbackSet === 1"
              label="SET / 输入一次 1"
              @press="pressFeedbackSet"
              @release="releaseFeedbackSet"
            />
            <MomentaryButton
              data-testid="feedback-break"
              :active="!feedbackConnected"
              label="RESET / 切断反馈"
              hint="按住切断，松开后重新接好"
              danger
              @press="breakFeedback"
              @release="restoreFeedback"
            />
          </div>
          <aside><strong>这个电路有一个缺点：</strong><span>它一旦记住 1，就只能靠切断反馈来清零。下一步用两个 NOR 门，让 SET 和 RESET 都成为正常输入。</span></aside>
        </div>
      </div>
    </section>

    <section class="section-block rs-section" aria-labelledby="rs-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 03</span><h3 id="rs-title">两个 NOR 门：既能记住，也能清除</h3></div>
        <p>或非门就是 OR 后再取反。两个 NOR 的输出交叉送回对方输入，便得到可置位、可复位的 RS 锁存器。</p>
      </header>

      <div class="nor-primer">
        <LogicGateSymbol type="nor" :input-a="0" :input-b="0" :output="1" />
        <div class="nor-copy">
          <span>NEW GATE / NOR</span><strong>Y = ¬(A + B)</strong>
          <p>输出端的小圆圈表示取反。只有 A、B 都为 0，NOR 才输出 1。</p>
          <table class="mini-table">
            <thead><tr><th>A</th><th>B</th><th>Y</th></tr></thead>
            <tbody><tr v-for="row in norTruthTable" :key="`${row.inputA}-${row.inputB}`"><td>{{ row.inputA }}</td><td>{{ row.inputB }}</td><td>{{ row.output }}</td></tr></tbody>
          </table>
        </div>
      </div>

      <div class="rs-workbench">
        <div class="rs-diagram-stack">
          <SRLatchDiagram :set="srSet" :reset="srReset" :q="srState.q" :q-bar="srState.qBar" />
          <div class="rs-outputs" aria-live="polite">
            <div :class="{ on: srState.q === 1, unknown: srState.q === null }"><span>Q</span><i /><strong>{{ displayBit(srState.q) }}</strong></div>
            <div :class="{ on: srState.qBar === 1, unknown: srState.qBar === null }"><span>Q̅</span><i /><strong>{{ displayBit(srState.qBar) }}</strong></div>
            <div class="mode-readout" :class="{ danger: srState.mode === 'invalid' || srState.mode === 'unsettled' }"><span>CURRENT MODE</span><strong>{{ srModeCopy.title }}</strong><small>{{ srModeCopy.detail }}</small></div>
          </div>
        </div>

        <div class="rs-console">
          <div class="rs-controls">
            <MomentaryButton data-testid="rs-set" :active="srSet === 1 && srReset === 0" label="S / SET" @press="pressSRSet" @release="releaseSRSet" />
            <MomentaryButton data-testid="rs-reset" :active="srReset === 1 && srSet === 0" label="R / RESET" @press="pressSRReset" @release="releaseSRReset" />
            <MomentaryButton data-testid="rs-invalid" :active="srSet === 1 && srReset === 1" label="S=1, R=1" hint="观察禁止状态" danger @press="pressInvalid" @release="releaseInvalid" />
            <button type="button" class="clear-button" data-testid="rs-clear" @click="clearSR"><span>TEACHING CLEAR</span><strong>恢复确定状态</strong><small>Q=0，Q̅=1</small></button>
          </div>

          <table class="state-table">
            <caption>RS LATCH STATE TABLE</caption>
            <thead><tr><th>S</th><th>R</th><th>动作</th><th>Q新</th></tr></thead>
            <tbody>
              <tr :class="{ active: srSet === 0 && srReset === 0 }"><td>0</td><td>0</td><td>保持</td><td>Q旧</td></tr>
              <tr :class="{ active: srSet === 1 && srReset === 0 }"><td>1</td><td>0</td><td>置位</td><td>1</td></tr>
              <tr :class="{ active: srSet === 0 && srReset === 1 }"><td>0</td><td>1</td><td>复位</td><td>0</td></tr>
              <tr class="danger-row" :class="{ active: srSet === 1 && srReset === 1 }"><td>1</td><td>1</td><td>禁止</td><td>?</td></tr>
            </tbody>
          </table>
          <aside class="term-note"><strong>这里准确地叫“锁存器”</strong><p>它会在输入有效时立刻改变，是电平敏感电路。只在时钟边沿采样的“触发器”，留到下一章。</p></aside>
        </div>
      </div>
    </section>

    <section class="section-block d-section" aria-labelledby="d-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 04</span><h3 id="d-title">D 锁存器：只留下 DATA 和 WRITE</h3></div>
        <p>电路自动把 D 转成互斥的 S、R。WRITE 打开时 Q 跟随 D；WRITE 关闭后 Q 不再理会 D。</p>
      </header>

      <div class="d-workbench">
        <div class="d-machine">
          <header><span>ONE-BIT MEMORY CELL</span><strong>外部只需要两个控制</strong></header>
          <div class="d-controls">
            <button type="button" class="toggle-control" :class="{ on: dData === 1 }" :aria-pressed="dData === 1" data-testid="d-data" @click="toggleDData"><span>DATA / D</span><i><b /></i><strong>{{ dData }}</strong><small>准备写入的值</small></button>
            <button type="button" class="toggle-control write" :class="{ on: dWrite === 1 }" :aria-pressed="dWrite === 1" data-testid="d-write" @click="toggleDWrite"><span>WRITE</span><i><b /></i><strong>{{ dWrite }}</strong><small>{{ dWrite ? '写入窗口打开' : '关闭并保持' }}</small></button>
          </div>
          <div class="memory-block" :class="{ writing: dWrite === 1 }">
            <span class="port input">D={{ dData }}</span>
            <div><small>D LATCH</small><strong>1-BIT<br />MEMORY</strong><em>{{ dWrite ? 'FOLLOW' : 'HOLD' }}</em></div>
            <span class="port write">WRITE={{ dWrite }}</span>
            <span class="port output">Q={{ dQ }}</span>
          </div>
          <div class="saved-lamp" :class="{ on: dQ === 1 }"><span>SAVED Q</span><i /><strong data-testid="d-q">{{ dQ }}</strong><small>{{ dWrite ? `正在跟随 D=${dData}` : `WRITE 已关闭，保存 ${dQ}` }}</small></div>
          <button type="button" class="clear-inline" data-testid="d-clear" @click="clearD">CLEAR / 恢复 Q=0</button>
        </div>

        <div class="d-inside">
          <header><span>LOOK INSIDE</span><strong>D 锁存器如何避免禁止状态</strong></header>
          <div class="signal-formulas">
            <div :class="{ on: dSignals.set === 1 }"><span>SET PATH</span><strong>S = WRITE · D = {{ dWrite }} · {{ dData }} = {{ dSignals.set }}</strong></div>
            <div :class="{ on: dSignals.reset === 1 }"><span>RESET PATH</span><strong>R = WRITE · ¬D = {{ dWrite }} · {{ flip(dData) }} = {{ dSignals.reset }}</strong></div>
          </div>
          <div class="inside-flow" aria-label="D 锁存器内部结构">
            <div><span>D={{ dData }}</span><strong>DATA</strong></div><i>→</i>
            <div><span>NOT + 2 AND</span><strong>S={{ dSignals.set }} / R={{ dSignals.reset }}</strong></div><i>→</i>
            <div><span>RS LATCH</span><strong>Q={{ dQ }}</strong></div>
          </div>
          <table class="state-table d-table">
            <caption>D LATCH STATE TABLE</caption>
            <thead><tr><th>WRITE</th><th>D</th><th>Q新</th><th>含义</th></tr></thead>
            <tbody>
              <tr :class="{ active: dWrite === 0 }"><td>0</td><td>任意</td><td>Q旧</td><td>保持</td></tr>
              <tr :class="{ active: dWrite === 1 && dData === 0 }"><td>1</td><td>0</td><td>0</td><td>写入 0</td></tr>
              <tr :class="{ active: dWrite === 1 && dData === 1 }"><td>1</td><td>1</td><td>1</td><td>写入 1</td></tr>
            </tbody>
          </table>
          <aside><strong>为什么不会 S=R=1？</strong><span>D 和 ¬D 不可能同时为 1，所以两个 AND 输出永远互斥。</span></aside>
        </div>
      </div>

      <div class="history-panel">
        <header><span>RECENT OPERATIONS</span><strong>最近六次状态变化</strong></header>
        <div class="history-grid" aria-live="polite">
          <div v-for="entry in dHistory" :key="entry.id"><b>D={{ entry.data }}</b><b>WRITE={{ entry.write }}</b><b>Q={{ entry.q }}</b><span>{{ entry.action }}</span></div>
          <p v-if="dHistory.length === 0">等待下一次操作……</p>
        </div>
      </div>
      <aside class="power-note"><strong>关于上电状态：</strong><span>本实验为了教学清晰，用 CLEAR 从 Q=0 开始。真实硬件通常需要复位或预置信号，不能假设刚通电就一定是 0。</span></aside>
    </section>

    <section class="section-block challenge-section" aria-labelledby="challenge-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 05</span><h3 id="challenge-title">操作任务：写入、保持、覆盖</h3></div>
        <p>不用选择答案，亲手完成一次完整的存储过程。顺序错了不会扣分，观察当前状态再继续即可。</p>
      </header>

      <div class="memory-challenge" data-testid="memory-challenge">
        <div class="challenge-steps">
          <div :class="{ active: challengeStep === 0, done: challengeStep > 0 }"><span>01</span><strong>写入 1</strong><p>将 D 设为 1，再打开 WRITE，使 Q=1。</p></div>
          <i aria-hidden="true">→</i>
          <div :class="{ active: challengeStep === 1, done: challengeStep > 1 }"><span>02</span><strong>关闭后保持</strong><p>关闭 WRITE，再把 D 改成 0；Q 必须仍为 1。</p></div>
          <i aria-hidden="true">→</i>
          <div :class="{ active: challengeStep === 2, done: challengeStep > 2 }"><span>03</span><strong>覆盖为 0</strong><p>重新打开 WRITE，让 Q 跟随 D 变成 0。</p></div>
        </div>

        <div class="challenge-console">
          <button type="button" :class="{ on: challengeData === 1 }" :aria-pressed="challengeData === 1" data-testid="challenge-data" @click="toggleChallengeData"><span>DATA</span><strong>{{ challengeData }}</strong><small>切换 D</small></button>
          <button type="button" :class="{ on: challengeWrite === 1 }" :aria-pressed="challengeWrite === 1" data-testid="challenge-write" @click="toggleChallengeWrite"><span>WRITE</span><strong>{{ challengeWrite }}</strong><small>{{ challengeWrite ? 'OPEN' : 'HOLD' }}</small></button>
          <div class="challenge-q" :class="{ on: challengeQ === 1 }"><span>SAVED Q</span><i /><strong>{{ challengeQ }}</strong></div>
          <button type="button" class="challenge-reset" @click="resetChallenge">重置任务</button>
        </div>

        <div class="challenge-status" :class="{ complete: challengeComplete }" aria-live="polite" data-testid="challenge-status">
          <template v-if="!challengeComplete"><span>STEP {{ challengeStep + 1 }} / 3</span><strong>{{ ['先把一个 1 写进 Q', '证明输入改变也不会丢失', '重新打开写入窗口并覆盖为 0'][challengeStep] }}</strong><p>当前：D={{ challengeData }}，WRITE={{ challengeWrite }}，Q={{ challengeQ }}</p></template>
          <template v-else><span>MEMORY TEST PASSED</span><strong>你已经完成一次真正的“写入 → 保持 → 覆盖”。</strong><p>组合电路只回答现在的输入；反馈让输出依赖过去，因此产生了状态。</p></template>
        </div>
      </div>
    </section>

    <footer class="chapter-bridge">
      <span class="bridge-icon" aria-hidden="true">Q</span>
      <div><strong>现在，WRITE 还需要由人来控制</strong><p>下一章将加入时钟和边沿：数据只在规定的一瞬间写入，并由多个触发器组成寄存器与计数器。</p></div>
      <span class="next-chapter">NEXT // CLOCK &amp; FLIP-FLOPS</span>
    </footer>
  </section>
</template>

<style scoped>
.memory-lab { overflow: hidden; color: #aeb9ae; border: 2px solid #3b493f; background: #090d0f; box-shadow: 8px 8px 0 #050607; }
.lab-bar { min-height: 54px; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 0 18px; border-bottom: 1px solid #37463c; background: #101511; }
.lab-title,.bus-status { display: flex; align-items: center; }
.lab-title { gap: 10px; }
.lab-led { width: 9px; height: 9px; border: 1px solid #85a07f; background: #78a26f; box-shadow: 0 0 10px rgba(120,162,111,.55); }
.lab-title h2,.bus-status { font: 700 10px/1 var(--font-mono); letter-spacing: .12em; }
.lab-title h2 { color: #bdc8bc; }
.bus-status { gap: 8px; color: #5d6c62; }
.bus-status strong { padding: 5px 7px; color: #d8a54e; border: 1px solid #67512f; background: #17140d; }
.section-block { padding: 30px 24px; border-bottom: 1px solid #354238; }
.compare-section,.rs-section,.challenge-section { background: #0a0f0c; }
.feedback-section,.d-section { background: #090d0b; }
.section-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 28px; margin-bottom: 22px; }
.section-heading div>span,.nor-copy>span,.feedback-equation>span,.history-panel header span,.d-machine>header span,.d-inside>header span { color: #657368; font: 700 9px/1 var(--font-mono); letter-spacing: .14em; }
.section-heading h3 { margin-top: 8px; color: #d7d0b9; font: 700 19px/1.2 var(--font-cn); letter-spacing: .05em; }
.section-heading p { max-width: 510px; color: #6c786e; font: 400 11px/1.65 var(--font-cn); text-align: right; }
.memory-compare,.feedback-workbench,.rs-workbench,.d-workbench { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 14px; }
.compare-card,.feedback-circuit,.feedback-console,.rs-diagram-stack,.rs-console,.d-machine,.d-inside,.nor-primer,.history-panel,.memory-challenge { min-width: 0; border: 1px solid #3c4a40; background: #0b100d; box-shadow: 4px 4px 0 #050705; }
.compare-card>header,.d-machine>header,.d-inside>header,.history-panel>header { min-height: 52px; display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 0 14px; border-bottom: 1px solid #334037; background: #101611; }
.compare-card>header span { color: #66746a; font: 700 8px/1 var(--font-mono); letter-spacing: .1em; }
.compare-card>header strong,.d-machine>header strong,.d-inside>header strong,.history-panel header strong { color: #c3c5b4; font: 700 10px/1.4 var(--font-cn); }
.lamp-stage { min-height: 164px; display: flex; align-items: center; justify-content: center; gap: 24px; padding: 20px; background: radial-gradient(circle at 35% 50%,rgba(224,164,71,.07),transparent 34%); }
.big-lamp { width: 76px; height: 76px; display: grid; place-items: center; border: 6px solid #46534a; border-radius: 50%; background: #202a23; box-shadow: inset 0 0 0 7px #0b100d; }
.big-lamp i { width: 31px; height: 31px; border-radius: 50%; background: #354139; }
.big-lamp.on { border-color: #e8b55b; background: #b8752c; box-shadow: inset 0 0 0 7px #6b461e,0 0 30px rgba(255,216,119,.5); }
.big-lamp.on i { background: #ffe08a; box-shadow: 0 0 15px #ffe08a; }
.lamp-stage>div { display: grid; gap: 8px; }
.lamp-stage span { color: #5e6c62; font: 700 8px/1 var(--font-mono); }
.lamp-stage strong { color: #d9a84f; font: 800 16px/1 var(--font-mono); }
.lamp-stage small { color: #78857b; font: 600 9px/1 var(--font-cn); }
.compare-card>:deep(.momentary-button),.compare-card>.dual-controls { margin: 0 12px 12px; }
.compare-card>p { margin: 0 12px 12px; padding: 11px; color: #728078; border-left: 3px solid #7b6138; background: #101510; font: 600 9px/1.55 var(--font-cn); }
.dual-controls { display: grid; grid-template-columns: repeat(2,1fr); gap: 8px; }
.clear-button { min-height: 86px; display: grid; align-content: center; gap: 7px; padding: 12px; color: #9b746b; border: 1px solid #704c43; background: #15100e; text-align: left; }
.clear-button:hover,.clear-button:focus-visible { color: #e2937d; border-color: #9c5d4f; outline: none; }
.clear-button span,.clear-button small { font: 700 8px/1 var(--font-mono); }
.clear-button strong { font: 700 10px/1.3 var(--font-cn); }
.clear-button small { color: #765951; }
.concept-banner { display: grid; grid-template-columns: auto 1fr auto 1fr; align-items: center; gap: 15px; margin-top: 14px; padding: 14px; color: #758279; border: 1px solid #3c493f; background: #101510; }
.concept-banner span { color: #dda64d; font: 700 9px/1 var(--font-cn); }
.concept-banner strong { font: 700 11px/1.4 var(--font-cn); }
.concept-banner i { color: #d39a42; font: 800 16px/1 var(--font-mono); font-style: normal; }
.feedback-circuit { position: relative; min-height: 360px; overflow: hidden; background: linear-gradient(rgba(111,139,117,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(111,139,117,.04) 1px,transparent 1px),#090e0b; background-size: 24px 24px; }
.input-node,.output-node,.or-block { position: absolute; z-index: 3; display: grid; place-items: center; align-content: center; gap: 7px; color: #68766c; border: 2px solid #4b594f; background: #111712; }
.input-node { left: 8%; top: 116px; width: 70px; height: 70px; }
.or-block { left: 42%; top: 104px; width: 120px; height: 95px; border-radius: 8px 52% 52% 8px; }
.output-node { right: 8%; top: 111px; width: 80px; height: 80px; border-radius: 50%; }
.input-node span,.output-node span,.or-block span { font: 800 9px/1 var(--font-mono); }
.input-node strong,.output-node strong { font: 800 17px/1 var(--font-mono); }
.or-block small { font: 600 8px/1 var(--font-cn); }
.output-node i { width: 22px; height: 22px; border-radius: 50%; background: #354139; }
.input-node.on,.or-block.on,.output-node.on { color: #e2ae52; border-color: #a27639; background: #19160e; }
.output-node.on i { background: #ffe08a; box-shadow: 0 0 14px #e9b553; }
.wire { position: absolute; z-index: 2; height: 3px; background: #465349; }
.wire.horizontal { left: calc(8% + 70px); right: 58%; top: 150px; }
.wire.output { left: calc(42% + 120px); right: calc(8% + 80px); top: 150px; }
.wire.on { background: #dfa344; box-shadow: 0 0 8px rgba(223,163,68,.55); }
.feedback-loop { position: absolute; z-index: 1; left: 24%; right: 18%; top: 150px; height: 135px; border-right: 3px solid #465349; border-bottom: 3px solid #465349; border-left: 3px solid #465349; }
.feedback-loop i { position: absolute; left: -3px; top: -2px; width: 22%; height: 3px; background: #465349; }
.feedback-loop b { position: absolute; bottom: 12px; left: 50%; color: #5d6b62; font: 700 8px/1 var(--font-mono); transform: translateX(-50%); }
.feedback-loop.on,.feedback-loop.on i { border-color: #dfa344; background-color: #dfa344; box-shadow: 0 0 8px rgba(223,163,68,.48); }
.feedback-loop.on { background: transparent; }
.feedback-loop.on b { color: #e0a94c; }
.feedback-loop.broken { border-left-style: dashed; border-bottom-color: #865247; }
.loop-status { position: absolute; bottom: 24px; left: 24px; color: #69766d; font: 700 8px/1 var(--font-mono); letter-spacing: .1em; }
.feedback-console { display: grid; align-content: center; gap: 12px; padding: 14px; }
.feedback-equation { display: grid; gap: 12px; padding: 16px; border: 1px solid #675431; background: #14130d; }
.feedback-equation strong { color: #dda94f; font: 800 clamp(16px,2vw,22px)/1.35 var(--font-mono); }
.feedback-equation p { color: #87948a; font: 600 10px/1.55 var(--font-cn); }
.feedback-console aside,.d-inside>aside { display: grid; grid-template-columns: auto 1fr; gap: 9px; padding: 12px; color: #748178; border-left: 3px solid #916d38; background: #101510; font: 600 9px/1.55 var(--font-cn); }
.feedback-console aside strong,.d-inside>aside strong { color: #dba54d; }
.nor-primer { display: grid; grid-template-columns: minmax(0,1fr) minmax(270px,.72fr); gap: 0; margin-bottom: 14px; }
.nor-copy { display: grid; align-content: center; gap: 12px; padding: 18px; border-left: 1px solid #344139; }
.nor-copy>strong { color: #ddb05a; font: 800 22px/1 var(--font-mono); }
.nor-copy p { color: #758279; font: 600 10px/1.55 var(--font-cn); }
.mini-table,.state-table { width: 100%; border-collapse: collapse; color: #78857c; font: 700 9px/1 var(--font-mono); text-align: center; }
.mini-table th,.mini-table td,.state-table th,.state-table td { height: 29px; border: 1px solid #354239; }
.mini-table th,.state-table th { color: #a0aa9f; background: #101611; }
.rs-workbench { grid-template-columns: minmax(0,1.35fr) minmax(310px,.75fr); }
.rs-diagram-stack { padding: 12px; }
.rs-outputs { display: grid; grid-template-columns: 110px 110px 1fr; gap: 8px; margin-top: 10px; }
.rs-outputs>div { min-height: 86px; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 5px 9px; padding: 10px; color: #68756c; border: 1px solid #36433a; background: #090e0b; }
.rs-outputs span,.rs-outputs small { font: 700 8px/1.35 var(--font-mono); }
.rs-outputs i { grid-row: 1/3; grid-column: 2; width: 27px; height: 27px; border: 4px solid #46534a; border-radius: 50%; background: #263129; }
.rs-outputs strong { font: 800 18px/1 var(--font-mono); }
.rs-outputs>div.on { color: #e1ad51; border-color: #856536; }
.rs-outputs>div.on i { border-color: #e8b55b; background: #ffe08a; box-shadow: 0 0 14px rgba(255,216,119,.6); }
.rs-outputs>div.unknown { color: #df8972; border-color: #925448; }
.rs-outputs>div.unknown i { border-color: #b46250; background: repeating-linear-gradient(45deg,#5c332b 0 4px,#231511 4px 8px); }
.rs-outputs .mode-readout { grid-template-columns: 1fr; align-content: center; }
.rs-outputs .mode-readout strong { color: #c7c7b4; font-size: 12px; }
.rs-outputs .mode-readout.danger { border-color: #925448; }
.rs-outputs .mode-readout.danger strong { color: #df8972; }
.rs-console { display: grid; gap: 12px; padding: 12px; }
.rs-controls { display: grid; grid-template-columns: repeat(2,1fr); gap: 8px; }
.state-table caption { padding: 9px; color: #59675d; font-size: 8px; letter-spacing: .12em; text-align: left; }
.state-table tr.active { color: #1b1408; background: #d19941; }
.state-table .danger-row.active { color: #2a110d; background: #d27c65; }
.term-note { padding: 12px; color: #748178; border-left: 3px solid #799470; background: #101510; }
.term-note strong { color: #a9c1a2; font: 700 10px/1.3 var(--font-cn); }
.term-note p { margin-top: 7px; font: 600 9px/1.55 var(--font-cn); }
.d-machine,.d-inside { padding-bottom: 12px; }
.d-controls { display: grid; grid-template-columns: repeat(2,1fr); gap: 8px; padding: 12px; }
.toggle-control { min-height: 82px; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 6px 10px; padding: 11px; color: #68756b; border: 1px solid #38463d; background: #090e0b; text-align: left; }
.toggle-control:hover,.toggle-control:focus-visible { border-color: #916d38; outline: none; }
.toggle-control span,.toggle-control small { font: 700 8px/1 var(--font-mono); }
.toggle-control strong { color: #8a968d; font: 800 22px/1 var(--font-mono); }
.toggle-control>i { grid-row: 1/4; grid-column: 2; width: 24px; height: 46px; display: flex; align-items: flex-end; padding: 3px; border: 2px solid #4b584f; background: #171e19; }
.toggle-control>i b { width: 100%; height: 17px; background: #66736a; transition: transform .18s ease; }
.toggle-control.on { color: #e1ab50; border-color: #9b7237; background: #19160e; }
.toggle-control.on>i b { background: #e0a447; transform: translateY(-20px); }
.memory-block { position: relative; width: min(310px,calc(100% - 90px)); min-height: 145px; display: grid; place-items: center; margin: 8px auto 14px; color: #8b978d; border: 4px solid #556258; background: #101611; }
.memory-block.writing { color: #e0aa4e; border-color: #a47739; background: #19160e; box-shadow: inset 0 0 25px rgba(210,151,59,.1); }
.memory-block>div { display: grid; place-items: center; gap: 8px; text-align: center; }
.memory-block small,.memory-block em { font: 700 8px/1 var(--font-mono); font-style: normal; }
.memory-block strong { color: #d0c79f; font: 800 16px/1.3 var(--font-mono); }
.memory-block .port { position: absolute; padding: 6px; color: #8a968c; border: 1px solid #455249; background: #090e0b; font: 700 8px/1 var(--font-mono); }
.memory-block .port.input { left: -57px; top: 33px; }
.memory-block .port.write { left: -72px; bottom: 24px; }
.memory-block .port.output { right: -50px; top: 59px; }
.saved-lamp { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 6px 12px; margin: 0 12px 10px; padding: 12px; color: #68756c; border: 1px solid #354239; background: #090e0b; }
.saved-lamp span,.saved-lamp small { font: 700 8px/1.35 var(--font-mono); }
.saved-lamp i { grid-row: 1/3; grid-column: 2; width: 34px; height: 34px; border: 5px solid #46534a; border-radius: 50%; background: #263129; }
.saved-lamp strong { font: 800 20px/1 var(--font-mono); }
.saved-lamp.on { color: #e1ad51; border-color: #856536; }
.saved-lamp.on i { border-color: #e8b55b; background: #ffe08a; box-shadow: 0 0 16px rgba(255,216,119,.6); }
.clear-inline { display: block; margin: 0 12px; padding: 10px 12px; color: #9c7167; border: 1px dashed #754c42; background: transparent; font: 700 8px/1 var(--font-mono); }
.d-inside { display: grid; align-content: start; gap: 12px; }
.signal-formulas { display: grid; grid-template-columns: repeat(2,1fr); gap: 8px; padding: 0 12px; }
.signal-formulas>div { display: grid; gap: 8px; padding: 11px; color: #66736a; border: 1px solid #354239; background: #090e0b; }
.signal-formulas span { font: 700 8px/1 var(--font-mono); }
.signal-formulas strong { font: 800 10px/1.4 var(--font-mono); }
.signal-formulas>div.on { color: #e0aa4d; border-color: #8d6938; background: #17140d; }
.inside-flow { display: grid; grid-template-columns: 1fr auto 1.4fr auto 1fr; align-items: center; gap: 8px; padding: 0 12px; }
.inside-flow>div { min-height: 76px; display: grid; place-items: center; align-content: center; gap: 8px; color: #68766c; border: 2px solid #4e5b52; background: #0d130f; text-align: center; }
.inside-flow span { font: 700 7px/1 var(--font-mono); }
.inside-flow strong { color: #c5c4b0; font: 800 9px/1.3 var(--font-mono); }
.inside-flow>i { color: #d49b42; font: 800 13px/1 var(--font-mono); font-style: normal; }
.d-table { width: calc(100% - 24px); margin: 0 12px; }
.d-inside>aside { margin: 0 12px; }
.history-panel { margin-top: 14px; }
.history-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 7px; padding: 12px; }
.history-grid>div { min-height: 68px; display: grid; grid-template-columns: repeat(3,auto); align-content: center; gap: 7px; padding: 9px; color: #728077; border: 1px solid #354239; background: #0a0f0c; }
.history-grid b { color: #d1a04a; font: 700 8px/1 var(--font-mono); }
.history-grid span { grid-column: 1/-1; font: 600 8px/1.45 var(--font-cn); }
.history-grid p { color: #5c6a60; font: 600 9px/1.5 var(--font-cn); }
.power-note { display: flex; gap: 8px; margin-top: 12px; padding: 12px; color: #748178; border-left: 3px solid #856536; background: #101510; font: 600 9px/1.55 var(--font-cn); }
.power-note strong { color: #daa44c; white-space: nowrap; }
.memory-challenge { padding: 14px; }
.challenge-steps { display: grid; grid-template-columns: 1fr auto 1fr auto 1fr; align-items: stretch; gap: 9px; }
.challenge-steps>div { min-height: 110px; display: grid; grid-template-columns: auto 1fr; align-content: center; gap: 7px 10px; padding: 12px; color: #69766d; border: 1px solid #37443b; background: #090e0b; }
.challenge-steps>div>span { grid-row: 1/3; width: 31px; height: 31px; display: grid; place-items: center; border: 1px solid #516057; font: 800 8px/1 var(--font-mono); }
.challenge-steps strong { color: #bfc1af; font: 700 11px/1.3 var(--font-cn); }
.challenge-steps p { font: 600 9px/1.5 var(--font-cn); }
.challenge-steps>i { align-self: center; color: #8c6937; font: 800 15px/1 var(--font-mono); font-style: normal; }
.challenge-steps>div.active { color: #d5a44d; border-color: #916d39; background: #17140d; }
.challenge-steps>div.done { color: #819c79; border-color: #62785d; background: #101810; }
.challenge-steps>div.done>span { color: #172013; background: #7d9975; }
.challenge-console { display: grid; grid-template-columns: 1fr 1fr 1fr auto; gap: 8px; margin-top: 12px; }
.challenge-console>button:not(.challenge-reset),.challenge-q { min-height: 82px; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 5px 10px; padding: 11px; color: #68756c; border: 1px solid #37443b; background: #0a0f0c; text-align: left; }
.challenge-console span,.challenge-console small { font: 700 8px/1 var(--font-mono); }
.challenge-console strong { font: 800 21px/1 var(--font-mono); }
.challenge-console>button.on,.challenge-q.on { color: #e0aa4e; border-color: #8e6a38; background: #18150e; }
.challenge-q i { grid-row: 1/3; grid-column: 2; width: 30px; height: 30px; border: 4px solid #46534a; border-radius: 50%; background: #263129; }
.challenge-q.on i { border-color: #e8b55b; background: #ffe08a; box-shadow: 0 0 14px rgba(255,216,119,.6); }
.challenge-reset { padding: 0 13px; color: #8d6b63; border: 1px dashed #6f4b43; background: transparent; font: 700 8px/1 var(--font-cn); }
.challenge-status { display: grid; grid-template-columns: auto 1fr; gap: 8px 14px; margin-top: 10px; padding: 14px; color: #758279; border-left: 4px solid #98703a; background: #101510; }
.challenge-status span { grid-row: 1/3; color: #d8a34b; font: 800 8px/1 var(--font-mono); }
.challenge-status strong { color: #c5c2ad; font: 700 11px/1.4 var(--font-cn); }
.challenge-status p { font: 600 9px/1.5 var(--font-cn); }
.challenge-status.complete { border-color: #75906e; background: #101810; }
.challenge-status.complete span,.challenge-status.complete strong { color: #9ebb96; }
.chapter-bridge { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 15px; padding: 23px 24px; color: #758178; background: #10130f; }
.bridge-icon { width: 36px; height: 36px; display: grid; place-items: center; color: #d2a04c; border: 1px solid #826538; font: 800 16px/1 var(--font-mono); }
.chapter-bridge strong { color: #c1baa5; font: 700 11px/1 var(--font-cn); }
.chapter-bridge p { margin-top: 6px; font: 400 11px/1.65 var(--font-cn); }
.next-chapter { color: #5e6a61; font: 700 9px/1 var(--font-mono); letter-spacing: .1em; }
@media(max-width:1040px){.memory-compare,.feedback-workbench,.rs-workbench,.d-workbench,.nor-primer{grid-template-columns:1fr}.nor-copy{border-top:1px solid #344139;border-left:0}.history-grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:720px){.lab-bar,.section-heading{align-items:flex-start;flex-direction:column}.lab-bar{padding:13px 14px}.bus-status{display:none}.section-block{padding:25px 13px}.section-heading p{text-align:left}.dual-controls,.rs-controls,.d-controls,.signal-formulas{grid-template-columns:1fr}.concept-banner{grid-template-columns:1fr}.concept-banner i{transform:rotate(90deg);text-align:center}.rs-outputs{grid-template-columns:repeat(2,1fr)}.rs-outputs .mode-readout{grid-column:1/-1}.inside-flow{grid-template-columns:1fr}.inside-flow>i{transform:rotate(90deg);text-align:center}.history-grid{grid-template-columns:1fr}.challenge-steps{grid-template-columns:1fr}.challenge-steps>i{transform:rotate(90deg);text-align:center}.challenge-console{grid-template-columns:repeat(2,1fr)}.chapter-bridge{grid-template-columns:auto 1fr;padding:18px 14px}.next-chapter{grid-column:1/-1}}
@media(max-width:480px){.challenge-console{grid-template-columns:1fr}.power-note{display:grid}.memory-block{width:calc(100% - 100px)}}
@media(prefers-reduced-motion:reduce){.lab-led,.big-lamp.on,.output-node.on i,.rs-outputs>div.on i,.saved-lamp.on i,.challenge-q.on i{box-shadow:none}.toggle-control>i b{transition:none}}
</style>
