<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { createAccumulatorMachine, stepAccumulatorMachine } from '../../lib/automation'
import { formatHexByte } from '../../lib/memoryArray'

const challengeProgram = Object.freeze([
  0x0a, 0x14, 0x1e, 0x00,
  0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00,
])

const machine = ref(createAccumulatorMachine(challengeProgram))
const prediction = ref<number | null>(null)
const running = ref(false)
const feedback = ref('先预测 10 + 20 + 30 的结果，再运行机器。')
let timer: ReturnType<typeof setInterval> | undefined

const machineCorrect = computed(() =>
  machine.value.phase === 'halted'
  && machine.value.haltReason === 'complete'
  && machine.value.accumulator === 0x3c
  && machine.value.memory[3] === 0x3c
  && machine.value.memory[0] === 0x0a
  && machine.value.memory[1] === 0x14
  && machine.value.memory[2] === 0x1e
  && machine.value.memory.slice(4).every((byte) => byte === 0),
)
const complete = computed(() => machineCorrect.value && prediction.value === 0x3c)

function stop() {
  if (timer) clearInterval(timer)
  timer = undefined
  running.value = false
}

function step() {
  if (machine.value.phase === 'halted') {
    stop()
    return
  }
  const result = stepAccumulatorMachine(machine.value)
  machine.value = result.state
  if (result.event === 'accumulate') feedback.value = `累加：ACC 现在是 ${result.state.accumulator}。`
  if (result.event === 'advance') feedback.value = `地址前进到 ${result.state.address}。`
  if (result.event === 'store-halt') feedback.value = '机器已把 3C 写入地址 3 并停机。'
  if (result.state.phase === 'halted') stop()
}

function toggleRun() {
  if (running.value) {
    stop()
    return
  }
  if (machine.value.phase === 'halted') return
  running.value = true
  timer = setInterval(step, 360)
}

function reset() {
  stop()
  machine.value = createAccumulatorMachine(challengeProgram)
  prediction.value = null
  feedback.value = '先预测 10 + 20 + 30 的结果，再运行机器。'
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="automation-challenge" data-testid="automation-challenge">
    <div class="challenge-program">
      <header><span>MEMORY PROGRAM</span><strong>三个数据字节 + 一个 00 结束标记</strong></header>
      <div><article v-for="(byte,index) in machine.memory.slice(0,4)" :key="index" :class="{ selected:machine.address===index, result:index===3 && machine.phase==='halted' }"><span>ADDR {{ index }}</span><strong>0x{{ formatHexByte(byte) }}</strong><small>{{ index<3 ? `${byte}₁₀` : byte===0 ? 'STOP HERE' : 'RESULT' }}</small></article></div>
      <p>机器应该计算：10 + 20 + 30，然后把总和写入地址 3。</p>
    </div>

    <div class="prediction-panel">
      <span>STEP 01 / PREDICT</span><strong>最终结果是哪一个字节？</strong>
      <div><button v-for="choice in [{value:0x2a,label:'0x2A / 42'},{value:0x3c,label:'0x3C / 60'},{value:0x60,label:'0x60 / 96'}]" :key="choice.value" type="button" :class="{ active:prediction===choice.value }" :data-testid="`prediction-${formatHexByte(choice.value)}`" @click="prediction=choice.value">{{ choice.label }}</button></div>
      <p v-if="prediction!==null">你的预测：0x{{ formatHexByte(prediction) }}。现在让机器验证。</p>
    </div>

    <div class="challenge-runner">
      <div class="challenge-state"><article><span>CLOCK</span><strong>{{ machine.clockCount }}</strong></article><article><span>PC</span><strong>{{ machine.address }}</strong></article><article><span>ACC</span><strong data-testid="challenge-acc">0x{{ formatHexByte(machine.accumulator) }}</strong></article><article><span>PHASE</span><strong>{{ machine.phase.toUpperCase() }}</strong></article></div>
      <div class="challenge-controls"><button type="button" class="step" data-testid="challenge-machine-step" :disabled="machine.phase==='halted' || running" @click="step">CLOCK ↑ / 单步</button><button type="button" :class="{ active:running }" data-testid="challenge-machine-run" :disabled="machine.phase==='halted'" @click="toggleRun">{{ running ? 'PAUSE' : 'AUTO RUN' }}</button><button type="button" class="reset" @click="reset">RESET TASK</button></div>
      <aside :class="{ complete, warning:machineCorrect && prediction!==0x3c }" aria-live="polite" data-testid="automation-challenge-status"><span>{{ complete ? 'MISSION COMPLETE' : machineCorrect ? 'CHECK PREDICTION' : 'MACHINE STATUS' }}</span><strong v-if="complete">内存提供数据，PC 提供地址，ACC 保存过去的结果，控制器决定下一拍做什么。</strong><strong v-else-if="machineCorrect">机器算出了 0x3C；修改你的预测即可完成任务。</strong><strong v-else>{{ feedback }}</strong></aside>
    </div>
  </div>
</template>

<style scoped>
.automation-challenge{display:grid;grid-template-columns:minmax(260px,.65fr) minmax(240px,.55fr) minmax(0,1fr);gap:12px}.challenge-program,.prediction-panel,.challenge-runner{border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.challenge-program>header{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:11px;border-bottom:1px solid #303c34;background:#101611}.challenge-program header span,.prediction-panel>span,.challenge-state span{color:#617067;font:700 7px/1 var(--font-mono);letter-spacing:.08em}.challenge-program header strong{color:#bfc2af;font:700 8px/1.2 var(--font-cn)}.challenge-program>div{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;padding:10px}.challenge-program article{display:grid;gap:6px;padding:9px;color:#657269;border:1px solid #344139;background:#0d130f}.challenge-program article span,.challenge-program article small{font:700 6px/1 var(--font-mono)}.challenge-program article strong{color:#c0c1af;font:800 12px/1 var(--font-mono)}.challenge-program article.selected{color:#dca64c;border-color:#8c6837;background:#18150d}.challenge-program article.result{color:#92b28a;border-color:#63805d;background:#101810}.challenge-program>p{margin:0 10px 10px;padding:9px;color:#718078;border-left:3px solid #7b966f;background:#101510;font:600 8px/1.45 var(--font-cn)}.prediction-panel{display:grid;align-content:start;gap:10px;padding:13px}.prediction-panel>strong{color:#c6c5b3;font:700 11px/1.3 var(--font-cn)}.prediction-panel>div{display:grid;gap:6px}.prediction-panel button{min-height:42px;color:#718078;border:1px solid #354239;background:#0d130f;font:800 8px/1 var(--font-mono)}.prediction-panel button.active{color:#211708;border-color:#dda64c;background:#ca903a}.prediction-panel p{color:#d0a04b;font:600 8px/1.4 var(--font-cn)}.challenge-runner{padding:11px}.challenge-state{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.challenge-state article{min-height:62px;display:grid;place-items:center;align-content:center;gap:7px;border:1px solid #344139;background:#0d130f}.challenge-state strong{color:#d8a44b;font:800 11px/1 var(--font-mono)}.challenge-controls{display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-top:8px}.challenge-controls button{min-height:46px;color:#718078;border:1px solid #3a473e;background:#0d130f;font:700 8px/1 var(--font-cn)}.challenge-controls button.step{color:#211708;border-color:#dda64c;background:#ca903a}.challenge-controls button.active{color:#9dbb95;border-color:#63805d;background:#101810}.challenge-controls button.reset{padding:0 10px;color:#9e776d;border-style:dashed;border-color:#714d44;background:#15100e;font:700 6px/1 var(--font-mono)}.challenge-runner>aside{display:grid;gap:7px;margin-top:8px;padding:10px;color:#718078;border-left:3px solid #b17e3a;background:#15130d}.challenge-runner aside span{color:#dba54c;font:800 7px/1 var(--font-mono)}.challenge-runner aside strong{font:600 8px/1.5 var(--font-cn)}.challenge-runner aside.complete{color:#9dbb95;border-color:#73906c;background:#101810}.challenge-runner aside.complete span{color:#92b38a}.challenge-runner aside.warning{border-color:#9b594b;background:#19100e}@media(max-width:1050px){.automation-challenge{grid-template-columns:1fr 1fr}.challenge-runner{grid-column:1/-1}}@media(max-width:650px){.automation-challenge{grid-template-columns:1fr}.challenge-runner{grid-column:1}.challenge-state,.challenge-controls{grid-template-columns:1fr}.challenge-controls button.reset{min-height:38px}}
</style>
