<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { bitsToDecimal, incrementWithCarry, type Bit } from '../../lib/binary'

type CounterSpeed = 'slow' | 'standard' | 'fast'

const speedDurations: Record<CounterSpeed, number> = {
  slow: 1000,
  standard: 600,
  fast: 260,
}

const bits = ref<Bit[]>([0, 0, 0, 0])
const flippedIndices = ref<number[]>([])
const overflow = ref(false)
const running = ref(false)
const speed = ref<CounterSpeed>('standard')
const counterSpeeds: CounterSpeed[] = ['slow', 'standard', 'fast']
const pulseCount = ref(0)
const history = ref<number[]>([0])
let timer: ReturnType<typeof setInterval> | undefined

const decimalValue = computed(() => bitsToDecimal(bits.value))

function stepCounter() {
  const result = incrementWithCarry(bits.value)
  bits.value = result.bits
  flippedIndices.value = result.flippedIndices
  overflow.value = result.overflow
  pulseCount.value += 1
  history.value = [...history.value, decimalValue.value].slice(-8)
}

function stop() {
  if (timer) clearInterval(timer)
  timer = undefined
  running.value = false
}

function start() {
  stop()
  running.value = true
  timer = setInterval(stepCounter, speedDurations[speed.value])
}

function toggleRun() {
  if (running.value) stop()
  else start()
}

function setSpeed(next: CounterSpeed) {
  speed.value = next
  if (running.value) start()
}

function resetCounter() {
  stop()
  bits.value = [0, 0, 0, 0]
  flippedIndices.value = []
  overflow.value = false
  pulseCount.value = 0
  history.value = [0]
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="binary-counter" data-testid="binary-counter">
    <header class="counter-header">
      <div><span>4-BIT BINARY COUNTER</span><strong>每个上升沿，让保存的数字加 1</strong></div>
      <div><b>{{ pulseCount }} CLOCK PULSES</b><span>{{ running ? 'AUTO RUNNING' : 'PAUSED' }}</span></div>
    </header>

    <div class="counter-story">
      <div><span>CLOCK ↑</span><strong>来一个脉冲</strong></div><i>→</i>
      <div><span>OLD STATE</span><strong>{{ history.at(-2) ?? 0 }}</strong></div><i>＋ 1 →</i>
      <div class="new-state"><span>NEW STATE</span><strong>{{ decimalValue }}</strong></div>
      <p>这不是重新计算一个临时答案，而是把新结果再次保存回四个触发器。</p>
    </div>

    <div class="counter-machine">
      <div class="counter-clock-bus"><span>CLOCK ↑</span><i /><strong>最低位先翻转，必要时变化继续向左传播</strong></div>
      <div class="counter-bits">
        <article v-for="(bit,index) in bits" :key="index" :class="{ flipped: flippedIndices.includes(index), on: bit === 1 }" :data-testid="`counter-bit-${index}`">
          <header><span>BIT {{ 3-index }}</span><strong>Q{{ 3-index }}</strong></header>
          <div class="tff-box"><span>D = Q̅</span><strong>DFF{{ 3-index }}</strong><small>约每 {{ 2 ** (3-index) }} 次脉冲翻转</small></div>
          <div class="counter-lamp"><i /><strong>{{ bit }}</strong></div>
          <footer>{{ flippedIndices.includes(index) ? 'THIS PULSE: FLIPPED' : 'THIS PULSE: HELD' }}</footer>
        </article>
      </div>
    </div>

    <div class="counter-readout">
      <div><span>BINARY STATE</span><strong data-testid="counter-binary">{{ bits.join('') }}<sub>2</sub></strong></div>
      <div><span>DECIMAL VALUE</span><strong data-testid="counter-decimal">{{ decimalValue }}<sub>10</sub></strong></div>
      <div class="overflow" :class="{ active: overflow }"><span>OVERFLOW</span><strong>{{ overflow ? '1111 → 0000' : 'NO' }}</strong><small>{{ overflow ? '4 位已经绕回零' : '仍在 0–15 范围内' }}</small></div>
    </div>

    <div class="counter-history">
      <span>RECENT COUNTS</span>
      <div><b v-for="(value,index) in history" :key="`${index}-${value}`" :class="{ current: index === history.length-1 }">{{ value }}</b></div>
    </div>

    <div class="counter-controls">
      <button type="button" class="step" data-testid="counter-step" @click="stepCounter"><span>CLOCK ↑</span><strong>单步 +1</strong></button>
      <button type="button" :class="{ active: running }" data-testid="counter-auto" @click="toggleRun"><span>AUTO</span><strong>{{ running ? '暂停' : '自动计数' }}</strong></button>
      <button type="button" class="reset" data-testid="counter-reset" @click="resetCounter"><span>RESET</span><strong>回到 0000</strong></button>
      <div class="speed-buttons"><button v-for="item in counterSpeeds" :key="item" type="button" :class="{ active: speed === item }" @click="setSpeed(item)">{{ {slow:'慢',standard:'标准',fast:'快'}[item] }}</button></div>
    </div>
  </div>
</template>

<style scoped>
.binary-counter{border:1px solid #3c4a40;background:#090e0b;box-shadow:5px 5px 0 #050705}.counter-header{min-height:66px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:0 16px;border-bottom:1px solid #344139;background:#101611}.counter-header>div{display:flex;align-items:center;gap:8px}.counter-header>div:first-child{display:grid;gap:7px}.counter-header span,.counter-story span,.counter-readout span,.counter-history>span{color:#5f6e63;font:700 8px/1 var(--font-mono);letter-spacing:.1em}.counter-header strong{color:#c8c7b4;font:700 12px/1.3 var(--font-cn)}.counter-header b{padding:7px 9px;color:#e1ad50;border:1px solid #7e5e31;background:#19150d;font:800 9px/1 var(--font-mono)}.counter-story{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:center;gap:10px;padding:14px;border-bottom:1px solid #303c34;background:#080d0a}.counter-story>div{min-height:75px;display:grid;place-items:center;align-content:center;gap:8px;color:#738077;border:1px solid #354239;background:#0d130f}.counter-story strong{color:#c6c6b4;font:800 18px/1 var(--font-mono)}.counter-story>i{color:#8d6a38;font:800 10px/1.3 var(--font-mono);font-style:normal}.counter-story .new-state{border-color:#876638;background:#17140d}.counter-story .new-state strong{color:#dda64c}.counter-story>p{grid-column:1/-1;margin:0;padding:9px;color:#748178;border-left:3px solid #799270;background:#101510;font:600 9px/1.5 var(--font-cn);text-align:center}.counter-machine{padding:14px;border-bottom:1px solid #303c34;background:#080d0a;overflow-x:auto}.counter-clock-bus{min-width:650px;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;padding-bottom:12px;color:#657269;font:700 7px/1 var(--font-mono)}.counter-clock-bus i{height:3px;background:#bd873c}.counter-clock-bus strong{color:#d49b42}.counter-bits{min-width:650px;display:grid;grid-template-columns:repeat(4,1fr);gap:18px}.counter-bits article{display:grid;gap:8px;padding:10px;color:#657269;border:1px solid #3b493f;background:#0b100d}.counter-bits article>header{display:flex;justify-content:space-between;padding-bottom:8px;border-bottom:1px dashed #354239}.counter-bits header span{font:700 7px/1 var(--font-mono)}.counter-bits header strong{color:#d0c394;font:800 9px/1 var(--font-mono)}.tff-box{min-height:94px;display:grid;place-items:center;align-content:center;gap:8px;border:3px solid #505d54;background:#111712;text-align:center}.tff-box span,.tff-box small{font:700 7px/1.3 var(--font-mono)}.tff-box strong{color:#c5c5b3;font:800 13px/1 var(--font-mono)}.counter-lamp{display:flex;align-items:center;justify-content:center;gap:12px;padding:9px;border:1px solid #354239;background:#0d130f}.counter-lamp i{width:31px;height:31px;border:5px solid #46534a;border-radius:50%;background:#263129}.counter-lamp strong{font:800 18px/1 var(--font-mono)}.counter-bits article.on{color:#e1ad51;border-color:#806137}.counter-bits article.on .counter-lamp i{border-color:#e8b55b;background:#ffe08a;box-shadow:0 0 14px rgba(255,216,119,.6)}.counter-bits article.flipped{box-shadow:inset 0 4px #d89d42}.counter-bits article.flipped .tff-box{border-color:#a17539;background:#19160e}.counter-bits footer{color:#536158;font:700 6px/1 var(--font-mono);text-align:center}.counter-bits article.flipped footer{color:#d79f46}.counter-readout{display:grid;grid-template-columns:1fr 1fr 1.2fr;gap:8px;padding:14px;background:#080d0a}.counter-readout>div{min-height:85px;display:grid;place-items:center;align-content:center;gap:8px;border:1px solid #3b493f;background:#0d130f;text-align:center}.counter-readout strong{color:#dba74e;font:800 20px/1 var(--font-mono)}.counter-readout small{color:#69766d;font:600 8px/1.4 var(--font-cn)}.counter-readout .overflow.active{color:#de8973;border-color:#925447;background:#19110f}.counter-readout .overflow.active strong{color:#df8b75}.counter-history{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px;margin:0 14px 12px;padding:10px;border:1px solid #354239;background:#0d130f}.counter-history>div{display:grid;grid-template-columns:repeat(8,1fr);gap:5px}.counter-history b{display:grid;place-items:center;min-height:28px;color:#657269;border:1px solid #303c34;font:800 8px/1 var(--font-mono)}.counter-history b.current{color:#241908;border-color:#dda64c;background:#c9913c}.counter-controls{display:grid;grid-template-columns:1fr 1fr 1fr 1.1fr;gap:8px;padding:0 14px 14px}.counter-controls>button{min-height:62px;display:grid;align-content:center;gap:7px;padding:10px;color:#718078;border:1px solid #3a473e;background:#0d130f;text-align:left}.counter-controls>button span{font:700 7px/1 var(--font-mono)}.counter-controls>button strong{font:700 10px/1 var(--font-cn)}.counter-controls>button.step{color:#211708;border-color:#dfa84b;background:#ce9239}.counter-controls>button.active{color:#a6c09e;border-color:#708b68;background:#111a12}.counter-controls>button.reset{color:#a47a70;border-style:dashed;border-color:#754e45}.speed-buttons{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.speed-buttons button{color:#68766c;border:1px solid #354239;background:#0d130f;font:700 8px/1 var(--font-cn)}.speed-buttons button.active{color:#211708;border-color:#dda64b;background:#c9913c}@media(max-width:760px){.counter-header{align-items:flex-start;flex-direction:column;padding:14px}.counter-header>div{flex-wrap:wrap}.counter-story{grid-template-columns:1fr}.counter-story>i{transform:rotate(90deg);text-align:center}.counter-story>p{grid-column:1}.counter-readout,.counter-controls{grid-template-columns:1fr}.counter-history{grid-template-columns:1fr}.counter-history>div{grid-template-columns:repeat(4,1fr)}}@media(prefers-reduced-motion:reduce){.counter-bits article.on .counter-lamp i{box-shadow:none}}
</style>
