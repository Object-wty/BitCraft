<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { BinaryState } from '../../lib/logicGates'
import { updateDLatch } from '../../lib/memory'
import {
  createMasterSlaveState,
  detectClockEdge,
  updateEdgeTriggeredD,
  updateMasterSlaveDFF,
  updateMasterWhileLow,
  type ClockWaveSample,
} from '../../lib/clock'
import ClockWaveform from './ClockWaveform.vue'

type ClockSpeed = 'slow' | 'standard' | 'fast'

const speedDurations: Record<ClockSpeed, number> = {
  slow: 900,
  standard: 520,
  fast: 240,
}

const clockLevel = ref<BinaryState>(0)
const clockRunning = ref(false)
const clockSpeed = ref<ClockSpeed>('standard')
const clockSpeeds: ClockSpeed[] = ['slow', 'standard', 'fast']
const clockTicks = ref(0)
let clockSampleId = 1
const clockSamples = ref<ClockWaveSample[]>([
  { id: clockSampleId, clock: 0, edge: 'none' },
])
let clockTimer: ReturnType<typeof setInterval> | undefined

function appendClockSample(sample: Omit<ClockWaveSample, 'id'>) {
  clockSampleId += 1
  clockSamples.value = [...clockSamples.value, { id: clockSampleId, ...sample }].slice(-12)
}

function stepClock() {
  const previous = clockLevel.value
  clockLevel.value = previous === 1 ? 0 : 1
  const edge = detectClockEdge(previous, clockLevel.value)
  if (edge === 'rising') clockTicks.value += 1
  appendClockSample({ clock: clockLevel.value, edge })
}

function stopClock() {
  if (clockTimer) clearInterval(clockTimer)
  clockTimer = undefined
  clockRunning.value = false
}

function startClock() {
  stopClock()
  clockRunning.value = true
  clockTimer = setInterval(stepClock, speedDurations[clockSpeed.value])
}

function toggleClockRun() {
  if (clockRunning.value) stopClock()
  else startClock()
}

function setClockSpeed(speed: ClockSpeed) {
  clockSpeed.value = speed
  if (clockRunning.value) startClock()
}

function resetClock() {
  stopClock()
  clockLevel.value = 0
  clockTicks.value = 0
  clockSampleId = 1
  clockSamples.value = [{ id: 1, clock: 0, edge: 'none' }]
}

const compareData = ref<BinaryState>(0)
const compareClock = ref<BinaryState>(0)
const latchQ = ref<BinaryState>(0)
const flipFlopQ = ref<BinaryState>(0)
const captureCount = ref(0)
let compareSampleId = 1
const compareSamples = ref<ClockWaveSample[]>([
  { id: compareSampleId, clock: 0, data: 0, q: 0, edge: 'none' },
])

function recordComparison(edge: ReturnType<typeof detectClockEdge> = 'none') {
  compareSampleId += 1
  compareSamples.value = [...compareSamples.value, {
    id: compareSampleId,
    clock: compareClock.value,
    data: compareData.value,
    q: flipFlopQ.value,
    edge,
  }].slice(-12)
}

function toggleCompareData() {
  compareData.value = compareData.value === 1 ? 0 : 1
  latchQ.value = updateDLatch(latchQ.value, compareData.value, compareClock.value)
  recordComparison()
}

function toggleCompareClock() {
  const previous = compareClock.value
  compareClock.value = previous === 1 ? 0 : 1
  latchQ.value = updateDLatch(latchQ.value, compareData.value, compareClock.value)
  const result = updateEdgeTriggeredD(
    flipFlopQ.value,
    compareData.value,
    previous,
    compareClock.value,
  )
  flipFlopQ.value = result.q
  if (result.captured) captureCount.value += 1
  recordComparison(result.edge)
}

function resetComparison() {
  compareData.value = 0
  compareClock.value = 0
  latchQ.value = 0
  flipFlopQ.value = 0
  captureCount.value = 0
  compareSampleId = 1
  compareSamples.value = [{ id: 1, clock: 0, data: 0, q: 0, edge: 'none' }]
}

const comparisonMessage = computed(() => {
  if (compareClock.value === 1) {
    return `CLK=1：锁存器持续开放，Q=${latchQ.value} 跟随 D；触发器 Q=${flipFlopQ.value} 已完成本次上升沿采样。`
  }
  return `CLK=0：锁存器和触发器都保持；下一次 0→1 才会让触发器读取 D。`
})

const masterData = ref<BinaryState>(0)
const masterSlave = ref(createMasterSlaveState())

function toggleMasterData() {
  masterData.value = masterData.value === 1 ? 0 : 1
  masterSlave.value = updateMasterWhileLow(masterSlave.value, masterData.value)
}

function toggleMasterClock() {
  masterSlave.value = updateMasterSlaveDFF(
    masterSlave.value,
    masterData.value,
    masterSlave.value.clock === 1 ? 0 : 1,
  )
}

function clearMasterSlave() {
  masterData.value = 0
  masterSlave.value = createMasterSlaveState()
}

onBeforeUnmount(stopClock)
</script>

<template>
  <section class="section-block clock-section" aria-labelledby="clock-title">
    <header class="section-heading">
      <div><span>EXPERIMENT 01</span><h3 id="clock-title">时钟不是钟表，而是一条反复变化的信号</h3></div>
      <p>CLK 在 0 和 1 之间切换。我们最关心的不是它保持多久，而是从 0 跳到 1 的那个上升沿。</p>
    </header>

    <div class="clock-console">
      <div class="clock-generator">
        <header><span>CLOCK GENERATOR</span><strong>方波发生器</strong></header>
        <div class="clock-readout" :class="{ high: clockLevel === 1 }">
          <div><span>CURRENT LEVEL</span><strong>CLK={{ clockLevel }}</strong><small>{{ clockLevel ? 'HIGH / 高电平' : 'LOW / 低电平' }}</small></div>
          <i aria-hidden="true"><b /></i>
          <div><span>RISING EDGES</span><strong>{{ clockTicks }}</strong><small>已经发生的 ↑ 数量</small></div>
        </div>
        <div class="clock-controls">
          <button type="button" data-testid="clock-step" @click="stepClock"><span>STEP</span><strong>{{ clockLevel ? '产生下降沿 ↓' : '产生上升沿 ↑' }}</strong></button>
          <button type="button" :class="{ active: clockRunning }" data-testid="clock-auto" @click="toggleClockRun"><span>AUTO</span><strong>{{ clockRunning ? '暂停时钟' : '自动运行' }}</strong></button>
          <button type="button" class="reset" @click="resetClock"><span>RESET</span><strong>回到 CLK=0</strong></button>
        </div>
        <div class="speed-controls" aria-label="时钟速度">
          <button v-for="speed in clockSpeeds" :key="speed" type="button" :class="{ active: clockSpeed === speed }" :aria-pressed="clockSpeed === speed" @click="setClockSpeed(speed)">{{ { slow:'慢速',standard:'标准',fast:'快速' }[speed] }}</button>
        </div>
      </div>

      <div class="wave-panel">
        <header><span>SIGNAL HISTORY</span><strong>每一次变化都留下一个采样格</strong></header>
        <ClockWaveform :samples="clockSamples" />
        <div class="edge-legend">
          <div><b>0</b><span>低电平</span></div><i>→</i><div class="rising"><b>↑</b><span>上升沿：触发写入</span></div><i>→</i><div><b>1</b><span>高电平</span></div><i>→</i><div><b>↓</b><span>下降沿</span></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section-block compare-section" aria-labelledby="edge-compare-title">
    <header class="section-heading">
      <div><span>EXPERIMENT 02</span><h3 id="edge-compare-title">电平与边沿：只差一个瞬间</h3></div>
      <p>D 锁存器在整个高电平期间都开着；D 触发器只在上升沿拍一张“快照”，随后 D 再变也不会影响 Q。</p>
    </header>

    <div class="comparison-controls">
      <button type="button" class="signal-switch" :class="{ on: compareData === 1 }" :aria-pressed="compareData === 1" data-testid="compare-data" @click="toggleCompareData"><span>DATA / D</span><i><b /></i><strong>{{ compareData }}</strong><small>随时可以改变</small></button>
      <button type="button" class="clock-switch" :class="{ high: compareClock === 1 }" :aria-pressed="compareClock === 1" data-testid="compare-clock" @click="toggleCompareClock"><span>CLOCK / CLK</span><strong>{{ compareClock }}</strong><small>{{ compareClock ? '点击产生下降沿 ↓' : '点击产生上升沿 ↑' }}</small></button>
      <div class="capture-meter"><span>CAPTURE COUNT</span><strong>{{ captureCount }}</strong><small>只有上升沿增加</small></div>
      <button type="button" class="clear-control" @click="resetComparison">CLEAR</button>
    </div>

    <div class="compare-machines">
      <article :class="{ open: compareClock === 1 }">
        <header><span>LEVEL-SENSITIVE</span><strong>D 锁存器</strong></header>
        <div class="device-symbol"><span>D={{ compareData }}</span><div><small>D LATCH</small><strong>{{ compareClock ? 'OPEN' : 'HOLD' }}</strong></div><span>Q={{ latchQ }}</span></div>
        <div class="device-lamp" :class="{ on: latchQ === 1 }"><i /><strong data-testid="latch-q">{{ latchQ }}</strong></div>
        <p>{{ compareClock ? 'CLK=1，门一直开着：此时改变 D，Q 会立即跟着变。' : 'CLK=0，门关闭：Q 保存旧值。' }}</p>
      </article>
      <article class="flip-flop" :class="{ captured: compareSamples.at(-1)?.edge === 'rising' }">
        <header><span>EDGE-TRIGGERED</span><strong>D 触发器</strong></header>
        <div class="device-symbol"><span>D={{ compareData }}</span><div><small>D FLIP-FLOP</small><strong>CLK &gt; ↑</strong></div><span>Q={{ flipFlopQ }}</span></div>
        <div class="device-lamp" :class="{ on: flipFlopQ === 1 }"><i /><strong data-testid="flipflop-q">{{ flipFlopQ }}</strong></div>
        <p>只在 CLK 从 0 变成 1 的瞬间读取 D；高电平期间改变 D，Q 仍保持。</p>
      </article>
    </div>

    <aside class="comparison-message" aria-live="polite" data-testid="comparison-message"><strong>当前观察：</strong><span>{{ comparisonMessage }}</span></aside>
    <ClockWaveform :samples="compareSamples" show-data show-q />
  </section>

  <section class="section-block master-section" aria-labelledby="master-title">
    <header class="section-heading">
      <div><span>EXPERIMENT 03</span><h3 id="master-title">打开触发器：两个锁存器轮流开门</h3></div>
      <p>主锁存器在 CLK=0 时收集 D；上升沿到来后主门关闭、从门打开，把主锁存器保存的值交给 Q。</p>
    </header>

    <div class="master-workbench">
      <div class="master-controls">
        <button type="button" class="signal-switch" :class="{ on: masterData === 1 }" :aria-pressed="masterData === 1" data-testid="master-data" @click="toggleMasterData"><span>DATA / D</span><i><b /></i><strong>{{ masterData }}</strong><small>{{ masterSlave.clock ? '主门关闭，D 暂时进不去' : '主门打开，MASTER 跟随 D' }}</small></button>
        <button type="button" class="clock-switch" :class="{ high: masterSlave.clock === 1 }" :aria-pressed="masterSlave.clock === 1" data-testid="master-clock" @click="toggleMasterClock"><span>CLOCK</span><strong>{{ masterSlave.clock }}</strong><small>{{ masterSlave.clock ? 'SLAVE OPEN' : 'MASTER OPEN' }}</small></button>
        <button type="button" class="clear-control" @click="clearMasterSlave">CLEAR</button>
      </div>
      <div class="master-flow">
        <div class="input-badge"><span>D</span><strong>{{ masterData }}</strong></div><i>→</i>
        <div class="latch-box" :class="{ open: masterSlave.clock === 0 }"><span>MASTER LATCH</span><strong>M={{ masterSlave.master }}</strong><small>{{ masterSlave.clock === 0 ? 'OPEN / 正在收集 D' : 'CLOSED / 保存边沿前的 D' }}</small></div><i>→</i>
        <div class="latch-box slave" :class="{ open: masterSlave.clock === 1 }"><span>SLAVE LATCH</span><strong>Q={{ masterSlave.q }}</strong><small>{{ masterSlave.clock === 1 ? 'OPEN / 接收 M' : 'CLOSED / 保持 Q' }}</small></div><i>→</i>
        <div class="master-lamp" :class="{ on: masterSlave.q === 1 }"><span>Q</span><i /><strong data-testid="master-q">{{ masterSlave.q }}</strong></div>
      </div>
      <div class="phase-cards">
        <div :class="{ active: masterSlave.clock === 0 }"><span>CLK=0</span><strong>主门开，从门关</strong><p>D 可以进入 M，但还到不了 Q。</p></div>
        <div class="edge-card"><span>CLK ↑</span><strong>交换的一瞬间</strong><p>M 冻结边沿前的 D，从门把 M 送到 Q。</p></div>
        <div :class="{ active: masterSlave.clock === 1 }"><span>CLK=1</span><strong>主门关，从门开</strong><p>此时再改变 D，也无法穿过主门。</p></div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.section-block{padding:30px 24px;border-bottom:1px solid #354238}.clock-section,.master-section{background:#0a0f0c}.compare-section{background:#090d0b}.section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:22px}.section-heading div>span,.clock-generator header span,.wave-panel header span{color:#657368;font:700 9px/1 var(--font-mono);letter-spacing:.14em}.section-heading h3{margin-top:8px;color:#d7d0b9;font:700 19px/1.2 var(--font-cn);letter-spacing:.05em}.section-heading p{max-width:510px;color:#6c786e;font:400 11px/1.65 var(--font-cn);text-align:right}.clock-console{display:grid;grid-template-columns:minmax(320px,.7fr) minmax(0,1.5fr);gap:14px}.clock-generator,.wave-panel,.compare-machines>article,.master-workbench{min-width:0;border:1px solid #3c4a40;background:#0b100d;box-shadow:4px 4px 0 #050705}.clock-generator>header,.wave-panel>header,.compare-machines article>header{min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 14px;border-bottom:1px solid #334037;background:#101611}.clock-generator header strong,.wave-panel header strong,.compare-machines header strong{color:#c4c5b3;font:700 10px/1.4 var(--font-cn)}.clock-readout{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:18px}.clock-readout>div{display:grid;place-items:center;gap:8px;text-align:center}.clock-readout span,.clock-readout small{color:#66746a;font:700 8px/1.3 var(--font-mono)}.clock-readout strong{color:#d0a04a;font:800 22px/1 var(--font-mono)}.clock-readout>i{width:62px;height:62px;display:grid;place-items:center;border:5px solid #4c5950;border-radius:50%;background:#202821}.clock-readout>i b{width:27px;height:27px;border-radius:50%;background:#3a463d}.clock-readout.high>i{border-color:#e4b057;background:#a76b2c;box-shadow:0 0 22px rgba(229,174,79,.5)}.clock-readout.high>i b{background:#ffe08a}.clock-controls{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding:0 12px 12px}.clock-controls button{min-height:61px;display:grid;align-content:center;gap:7px;padding:9px;color:#738077;border:1px solid #3a473e;background:#0a0f0c;text-align:left}.clock-controls button:hover,.clock-controls button:focus-visible{color:#dda74c;border-color:#8b6837;outline:none}.clock-controls span{font:700 7px/1 var(--font-mono)}.clock-controls strong{font:700 9px/1.35 var(--font-cn)}.clock-controls button.active{color:#d8b15f;border-color:#718b69;background:#111a12}.clock-controls button.reset{color:#a9796e;border-color:#6f4c43}.speed-controls{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:0 12px 12px}.speed-controls button{padding:8px;color:#647168;border:1px solid #344139;background:#0a0f0c;font:700 8px/1 var(--font-cn)}.speed-controls button.active{color:#1e1608;border-color:#dca64b;background:#c98f39}.wave-panel{padding-bottom:12px}.wave-panel>:deep(.waveform){margin:12px}.edge-legend{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;margin:0 12px;padding:12px;color:#718078;border:1px solid #354239;background:#090e0b}.edge-legend div{display:grid;place-items:center;gap:5px}.edge-legend b{color:#c0c4b1;font:800 13px/1 var(--font-mono)}.edge-legend span{font:600 8px/1.3 var(--font-cn)}.edge-legend i{color:#8b6938;font-style:normal}.edge-legend .rising b{color:#dda64c}.comparison-controls,.master-controls{display:grid;grid-template-columns:1fr 1fr .7fr auto;gap:8px;margin-bottom:14px}.signal-switch,.clock-switch,.capture-meter{min-height:82px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px 10px;padding:11px;color:#68756c;border:1px solid #38463d;background:#0a0f0c;text-align:left}.signal-switch:hover,.clock-switch:hover,.signal-switch:focus-visible,.clock-switch:focus-visible{border-color:#916d38;outline:none}.signal-switch span,.signal-switch small,.clock-switch span,.clock-switch small,.capture-meter span,.capture-meter small{font:700 8px/1.2 var(--font-mono)}.signal-switch strong,.clock-switch strong,.capture-meter strong{font:800 22px/1 var(--font-mono)}.signal-switch>i{grid-row:1/4;grid-column:2;width:24px;height:46px;display:flex;align-items:flex-end;padding:3px;border:2px solid #4b584f;background:#171e19}.signal-switch>i b{width:100%;height:17px;background:#66736a;transition:transform .18s ease}.signal-switch.on,.clock-switch.high{color:#e0aa4e;border-color:#916c38;background:#19160e}.signal-switch.on>i b{background:#e0a447;transform:translateY(-20px)}.capture-meter{color:#8da684;border-color:#53694f;background:#101810}.clear-control{padding:0 13px;color:#9b7167;border:1px dashed #704b42;background:transparent;font:700 8px/1 var(--font-mono)}.compare-machines{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin-bottom:14px}.compare-machines article{padding-bottom:12px}.compare-machines article.open,.compare-machines article.captured{border-color:#876638}.device-symbol{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:9px;padding:18px}.device-symbol>span{padding:7px;color:#d2a04a;border:1px solid #675330;background:#15130d;font:800 9px/1 var(--font-mono)}.device-symbol>div{min-height:105px;display:grid;place-items:center;align-content:center;gap:9px;color:#77857b;border:4px solid #556258;background:#101611}.device-symbol small{font:700 8px/1 var(--font-mono)}.device-symbol strong{color:#d1c79f;font:800 14px/1.3 var(--font-mono)}.device-lamp{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 18px;padding:10px;color:#69766d;border:1px solid #354239;background:#090e0b}.device-lamp i,.master-lamp i{width:32px;height:32px;border:5px solid #46534a;border-radius:50%;background:#263129}.device-lamp strong{font:800 20px/1 var(--font-mono)}.device-lamp.on{color:#e1ad51;border-color:#856536}.device-lamp.on i,.master-lamp.on i{border-color:#e8b55b;background:#ffe08a;box-shadow:0 0 16px rgba(255,216,119,.6)}.compare-machines article>p{margin:10px 18px 0;color:#748178;font:600 9px/1.55 var(--font-cn)}.comparison-message{display:flex;gap:8px;margin-bottom:12px;padding:12px;color:#758279;border-left:3px solid #98703a;background:#101510;font:600 9px/1.55 var(--font-cn)}.comparison-message strong{color:#dda64c;white-space:nowrap}.master-workbench{padding:14px}.master-controls{grid-template-columns:1fr 1fr auto}.master-flow{display:grid;grid-template-columns:auto auto 1fr auto 1fr auto auto;align-items:center;gap:9px;margin-top:4px;padding:20px;border:1px solid #354239;background:#080d0a;overflow-x:auto}.master-flow>i{color:#8c6937;font:800 15px/1 var(--font-mono);font-style:normal}.input-badge,.master-lamp{min-width:70px;display:grid;place-items:center;gap:7px;padding:12px;color:#718078;border:1px solid #3b493f;background:#0d130f}.input-badge span,.master-lamp span{font:700 8px/1 var(--font-mono)}.input-badge strong,.master-lamp strong{font:800 20px/1 var(--font-mono)}.latch-box{min-width:190px;min-height:118px;display:grid;place-items:center;align-content:center;gap:9px;color:#66736a;border:4px solid #505d54;background:#101611;text-align:center}.latch-box span,.latch-box small{font:700 8px/1.3 var(--font-mono)}.latch-box strong{color:#c7c7b4;font:800 16px/1 var(--font-mono)}.latch-box.open{color:#dda74d;border-color:#99713a;background:#19160e}.master-lamp i{width:31px;height:31px}.master-lamp.on{color:#e0aa4e}.phase-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}.phase-cards>div{display:grid;gap:7px;padding:12px;color:#6d7a71;border:1px solid #354239;background:#0a0f0c}.phase-cards span{font:800 8px/1 var(--font-mono)}.phase-cards strong{color:#bfc2af;font:700 10px/1.3 var(--font-cn)}.phase-cards p{font:600 9px/1.5 var(--font-cn)}.phase-cards>div.active{color:#dda64d;border-color:#876638;background:#17140d}.phase-cards .edge-card{border-style:dashed}.phase-cards .edge-card span{color:#9fbd96}@media(max-width:1000px){.clock-console{grid-template-columns:1fr}.comparison-controls{grid-template-columns:repeat(2,1fr)}}@media(max-width:720px){.section-block{padding:25px 13px}.section-heading{align-items:flex-start;flex-direction:column}.section-heading p{text-align:left}.clock-controls,.compare-machines,.phase-cards{grid-template-columns:1fr}.comparison-controls,.master-controls{grid-template-columns:1fr}.master-flow{min-width:620px}.comparison-message{display:grid}}@media(prefers-reduced-motion:reduce){.clock-readout.high>i,.device-lamp.on i,.master-lamp.on i{box-shadow:none}.signal-switch>i b{transition:none}}
</style>
