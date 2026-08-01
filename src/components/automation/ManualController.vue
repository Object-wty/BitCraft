<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  createAccumulatorMachine,
  DEFAULT_AUTOMATION_PROGRAM,
  stepAccumulatorMachine,
  type AutomationEvent,
  type MachineTrace,
} from '../../lib/automation'
import { formatHexByte, readMemory } from '../../lib/memoryArray'

const machine = ref(createAccumulatorMachine())
const lastTrace = ref<MachineTrace | null>(null)
const feedback = ref('先按 ACCUMULATE，把地址 0 的 03 加入 ACC。')
const rejected = ref(false)

const operand = computed(() => readMemory(machine.value.memory, machine.value.address))
const expectedAction = computed(() => {
  if (machine.value.phase === 'halted') return 'HALTED'
  if (machine.value.phase === 'advance') return 'NEXT ADDRESS'
  return operand.value === 0 ? 'STORE & HALT' : 'ACCUMULATE'
})

function reject(message: string) {
  rejected.value = true
  feedback.value = message
}

function perform(expectedEvent: AutomationEvent) {
  const result = stepAccumulatorMachine(machine.value)
  if (result.event !== expectedEvent) {
    reject(`顺序不对：当前应执行 ${expectedAction.value}，机器状态没有改变。`)
    return
  }
  rejected.value = false
  machine.value = result.state
  lastTrace.value = result.trace
  if (result.event === 'accumulate') feedback.value = `ACC 已保存新总和 ${result.state.accumulator}；下一步只让地址计数器前进。`
  if (result.event === 'advance') feedback.value = `PC 已前进到地址 ${result.state.address}；下一步读取并累加这个字节。`
  if (result.event === 'store-halt') feedback.value = `结果 0x${formatHexByte(result.state.accumulator)} 已写回结束地址，机器停机。`
}

function reset() {
  machine.value = createAccumulatorMachine(DEFAULT_AUTOMATION_PROGRAM)
  lastTrace.value = null
  rejected.value = false
  feedback.value = '先按 ACCUMULATE，把地址 0 的 03 加入 ACC。'
}
</script>

<template>
  <div class="manual-controller" data-testid="manual-controller">
    <div class="manual-machine">
      <div class="memory-strip"><header><span>MEMORY</span><strong>当前地址由 PC 指向</strong></header><div><article v-for="(byte,index) in machine.memory.slice(0,4)" :key="index" :class="{ selected:machine.address===index }"><span>ADDR {{ index }}</span><strong>0x{{ formatHexByte(byte) }}</strong><small>{{ machine.address===index ? 'READING' : 'WAIT' }}</small></article></div></div>
      <div class="module-row">
        <article :class="{ active:machine.phase==='advance' }"><span>PROGRAM COUNTER</span><strong>PC={{ machine.address }}</strong><small>负责提供内存地址</small></article><i>→</i>
        <article class="memory-output"><span>MEMORY OUTPUT</span><strong>0x{{ formatHexByte(operand) }}</strong><small>{{ operand }}<sub>10</sub></small></article><i>→</i>
        <article :class="{ active:machine.phase==='accumulate' && operand!==0 }"><span>8-BIT ADDER</span><strong>{{ machine.accumulator }} + {{ operand }}</strong><small>= {{ (machine.accumulator + operand) & 255 }}</small></article><i>→</i>
        <article :class="{ active:lastTrace?.signals.accWrite===1 }"><span>ACC REGISTER</span><strong data-testid="manual-acc">ACC={{ machine.accumulator }}</strong><small>保存过去的总和</small></article>
      </div>
      <div class="human-badge"><span>HUMAN CONTROLLER</span><strong>现在由你决定哪条控制线得到脉冲</strong><small>EXPECTED: {{ expectedAction }}</small></div>
    </div>

    <div class="manual-controls">
      <button type="button" :class="{ expected:expectedAction==='ACCUMULATE' }" data-testid="manual-accumulate" @click="perform('accumulate')"><span>ACC_WRITE</span><strong>ACCUMULATE</strong><small>保存 ACC + MEMORY[PC]</small></button>
      <button type="button" :class="{ expected:expectedAction==='NEXT ADDRESS' }" data-testid="manual-next" @click="perform('advance')"><span>PC_INC</span><strong>NEXT ADDRESS</strong><small>只让地址计数器 +1</small></button>
      <button type="button" :class="{ expected:expectedAction==='STORE & HALT' }" data-testid="manual-store" @click="perform('store-halt')"><span>MEM_WRITE + HALT</span><strong>STORE &amp; HALT</strong><small>把 ACC 写回 00 位置</small></button>
      <button type="button" class="reset" @click="reset">RESET</button>
    </div>

    <div class="control-table">
      <div class="table-head"><span>CONTROL SIGNAL</span><span>ACC_WRITE</span><span>PC_INC</span><span>MEM_WRITE</span><span>HALT</span></div>
      <div :class="{ active:expectedAction==='ACCUMULATE' }"><strong>ACCUMULATE</strong><b>1</b><b>0</b><b>0</b><b>0</b></div>
      <div :class="{ active:expectedAction==='NEXT ADDRESS' }"><strong>ADVANCE</strong><b>0</b><b>1</b><b>0</b><b>0</b></div>
      <div :class="{ active:expectedAction==='STORE & HALT' || expectedAction==='HALTED' }"><strong>STORE / HALT</strong><b>0</b><b>0</b><b>1</b><b>1</b></div>
    </div>

    <aside :class="{ rejected }" aria-live="polite" data-testid="manual-feedback"><strong>{{ rejected ? 'CONTROL REJECTED' : machine.phase==='halted' ? 'MACHINE HALTED' : 'CONTROL ACCEPTED' }}</strong><span>{{ feedback }}</span></aside>
  </div>
</template>

<style scoped>
.manual-controller{border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.manual-machine{padding:14px;border-bottom:1px solid #303c34;background:#080d0a}.memory-strip{border:1px solid #354239;background:#0d130f}.memory-strip header{display:flex;justify-content:space-between;padding:10px;border-bottom:1px solid #303c34}.memory-strip header span,.module-row span,.human-badge span,.manual-controls span,.table-head{color:#617067;font:700 7px/1 var(--font-mono);letter-spacing:.08em}.memory-strip header strong{color:#bfc2af;font:700 9px/1.2 var(--font-cn)}.memory-strip>div{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px}.memory-strip article{display:grid;grid-template-columns:1fr auto;gap:6px;padding:8px;color:#627067;border:1px solid #344139;background:#090e0b}.memory-strip article span,.memory-strip article small{font:700 6px/1 var(--font-mono)}.memory-strip article strong{color:#bfc0ad;font:800 11px/1 var(--font-mono)}.memory-strip article small{grid-column:1/-1}.memory-strip article.selected{color:#dca64c;border-color:#8c6837;background:#18150d;box-shadow:inset 3px 0 #d49b42}.module-row{display:grid;grid-template-columns:1fr auto 1fr auto 1fr auto 1fr;align-items:center;gap:9px;margin-top:12px}.module-row>article{min-height:100px;display:grid;place-items:center;align-content:center;gap:8px;color:#66736a;border:3px solid #4d5a51;background:#0e140f;text-align:center}.module-row>article.active{color:#dda64c;border-color:#926c38;background:#19160e}.module-row strong{color:#c7c5b2;font:800 12px/1 var(--font-mono)}.module-row small{font:600 7px/1.3 var(--font-cn)}.module-row>i{color:#8f6b38;font-style:normal}.human-badge{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding:10px;color:#718078;border:1px dashed #6e5735;background:#15130d}.human-badge strong{color:#d0c195;font:700 10px/1.2 var(--font-cn)}.human-badge small{color:#dda64c;font:800 7px/1 var(--font-mono)}.manual-controls{display:grid;grid-template-columns:repeat(3,1fr) auto;gap:8px;padding:14px}.manual-controls button{min-height:72px;display:grid;align-content:center;gap:7px;padding:10px;color:#718078;border:1px solid #3a473e;background:#0d130f;text-align:left}.manual-controls button:hover,.manual-controls button:focus-visible{border-color:#976f39;outline:none}.manual-controls strong{font:800 10px/1 var(--font-mono)}.manual-controls small{font:600 8px/1.3 var(--font-cn)}.manual-controls button.expected{color:#211708;border-color:#dfa84c;background:#cb913b;box-shadow:3px 3px 0 #050705}.manual-controls button.expected span{color:#5b3b12}.manual-controls button.reset{color:#a0786e;border-style:dashed;border-color:#704c43;background:#15100e;font:700 7px/1 var(--font-mono)}.control-table{margin:0 14px;border:1px solid #344139}.control-table>div{display:grid;grid-template-columns:1.4fr repeat(4,1fr);align-items:center;min-height:35px;border-bottom:1px solid #2f3a32}.control-table>div:last-child{border:0}.control-table>*{text-align:center}.control-table strong,.control-table b{font:800 7px/1 var(--font-mono)}.control-table strong{text-align:left;padding-left:9px;color:#717f74}.control-table b{color:#556259}.control-table .active{background:#17140d}.control-table .active strong,.control-table .active b{color:#dca64c}.control-table .table-head span{padding:8px 3px}.manual-controller>aside{display:flex;gap:9px;margin:12px 14px 14px;padding:11px;color:#748178;border-left:3px solid #7d9874;background:#101510;font:600 9px/1.5 var(--font-cn)}.manual-controller>aside strong{color:#91b188;font:800 7px/1 var(--font-mono);white-space:nowrap}.manual-controller>aside.rejected{border-color:#9c594a;background:#19100e}.manual-controller>aside.rejected strong{color:#df8a75}@media(max-width:900px){.module-row{grid-template-columns:1fr}.module-row>i{transform:rotate(90deg);text-align:center}.manual-controls{grid-template-columns:1fr}.manual-controls button.reset{min-height:40px}}@media(max-width:650px){.memory-strip>div{grid-template-columns:repeat(2,1fr)}.control-table{overflow-x:auto}.control-table>div{min-width:560px}.manual-controller>aside{display:grid}}
</style>
