<script setup lang="ts">
import { computed, ref } from 'vue'
import { ALU_OPERATIONS, evaluateAlu, getAluOperationMeta, type AluFlags, type AluOperation } from '../../lib/alu'
import { formatHexByte } from '../../lib/memoryArray'

interface Task {
  title: string
  prompt: string
  operation: AluOperation
  inputA: number
  inputB: number
  result: number
  flags: Partial<AluFlags>
  reason: string
}

const tasks: Task[] = [
  { title:'发现 8 位溢出', prompt:'用 ADD 计算 200 + 100。', operation:'add', inputA:0xc8, inputB:0x64, result:0x2c, flags:{carry:1}, reason:'300 超出 8 位，低字节是 2C，CY=1。' },
  { title:'用掩码保留低四位', prompt:'用 AND 计算 AA 与 0F。', operation:'and', inputA:0xaa, inputB:0x0f, result:0x0a, flags:{carry:0}, reason:'0F 只有低四位为 1，因此结果保留 AA 的低四位。' },
  { title:'翻转一个字节', prompt:'用 XOR 计算 55 与 FF。', operation:'xor', inputA:0x55, inputB:0xff, result:0xaa, flags:{sign:1}, reason:'与 FF 异或会翻转每一位，55 变成 AA。' },
  { title:'观察借位和最高位', prompt:'用 SUB 计算 00 − 01。', operation:'sub', inputA:0x00, inputB:0x01, result:0xff, flags:{carry:1,sign:1}, reason:'8 位原始结果为 FF，同时 BORROW=1、最高位 S=1。' },
  { title:'比较但不要覆盖 ACC', prompt:'用 CMP 比较 2A 与 2A。', operation:'compare', inputA:0x2a, inputB:0x2a, result:0x00, flags:{zero:1}, reason:'差为 00，所以 Z=1；COMPARE 只更新标志，ACC 继续保持 FF。' },
]

const step = ref(0)
const operation = ref<AluOperation>('add')
const inputA = ref(0)
const inputB = ref(0)
const accumulator = ref(0)
const flags = ref<AluFlags>({ carry:0, zero:1, sign:0 })
const feedback = ref('根据任务设置功能、A 和 B，再按 CLOCK。')

const complete = computed(() => step.value >= tasks.length)
const currentTask = computed(() => tasks[Math.min(step.value, tasks.length-1)]!)
const live = computed(() => evaluateAlu(operation.value,inputA.value,inputB.value))
const aChoices = [0x00,0x2a,0x55,0xaa,0xc8]
const bChoices = [0x01,0x0f,0x2a,0x64,0xff]

function clock() {
  if (complete.value) return
  const task = currentTask.value
  const result = live.value
  const flagsMatch = Object.entries(task.flags).every(([name,value]) => result.flags[name as keyof AluFlags]===value)
  if (operation.value!==task.operation || inputA.value!==task.inputA || inputB.value!==task.inputB || result.result!==task.result || !flagsMatch) {
    feedback.value = '当前功能、输入或标志不符合任务；状态没有保存，可以继续调整。'
    return
  }
  if (result.writeResult) accumulator.value = result.result
  flags.value = { ...result.flags }
  feedback.value = task.reason
  step.value += 1
}

function reset() {
  step.value=0
  operation.value='add'
  inputA.value=0
  inputB.value=0
  accumulator.value=0
  flags.value={carry:0,zero:1,sign:0}
  feedback.value='根据任务设置功能、A 和 B，再按 CLOCK。'
}
</script>

<template>
  <div class="alu-challenge" data-testid="alu-challenge">
    <div class="task-list"><article v-for="(task,index) in tasks" :key="task.title" :class="{ active:step===index, done:step>index }"><span>{{ String(index+1).padStart(2,'0') }}</span><div><strong>{{ task.title }}</strong><p>{{ task.prompt }}</p></div><b>{{ step>index?'DONE':step===index?'NOW':'WAIT' }}</b></article></div>
    <div class="challenge-console">
      <header><span>ALU COMMISSIONING TEST</span><strong>{{ complete ? '全部功能验证完成' : currentTask.prompt }}</strong></header>
      <div class="challenge-select"><div><span>OPERATION</span><button v-for="item in ALU_OPERATIONS" :key="item.operation" type="button" :class="{ active:operation===item.operation }" :data-testid="`challenge-op-${item.operation}`" @click="operation=item.operation"><b>{{ item.codeBits }}</b><strong>{{ item.shortName }}</strong></button></div><div><span>INPUT A</span><button v-for="value in aChoices" :key="value" type="button" :class="{ active:inputA===value }" :data-testid="`challenge-a-${formatHexByte(value)}`" @click="inputA=value">{{ formatHexByte(value) }}</button></div><div><span>INPUT B</span><button v-for="value in bChoices" :key="value" type="button" :class="{ active:inputB===value }" :data-testid="`challenge-b-${formatHexByte(value)}`" @click="inputB=value">{{ formatHexByte(value) }}</button></div></div>
      <div class="challenge-live"><article><span>FUNCTION</span><strong>{{ getAluOperationMeta(operation).shortName }}</strong><small>{{ getAluOperationMeta(operation).codeBits }}</small></article><article><span>LIVE RESULT</span><strong>0x{{ formatHexByte(live.result) }}</strong><small>{{ live.result }}</small></article><article><span>LIVE FLAGS</span><strong>CY{{ live.flags.carry }} Z{{ live.flags.zero }} S{{ live.flags.sign }}</strong><small>{{ live.writeResult?'ACC WILL WRITE':'ACC WILL HOLD' }}</small></article><article><span>SAVED ACC</span><strong data-testid="challenge-saved-acc">0x{{ formatHexByte(accumulator) }}</strong><small>CY{{ flags.carry }} Z{{ flags.zero }} S{{ flags.sign }}</small></article></div>
      <button type="button" class="challenge-clock" data-testid="alu-challenge-clock" :disabled="complete" @click="clock"><span>CLOCK ↑</span><strong>{{ live.writeResult?'SAVE RESULT + FLAGS':'SAVE FLAGS / HOLD ACC' }}</strong></button>
      <aside :class="{ complete }" aria-live="polite" data-testid="alu-challenge-status"><span>{{ complete?'ALU TEST PASSED':`TASK ${step+1} / ${tasks.length}` }}</span><strong>{{ complete?'三位功能码选择运算；CLOCK 保存结果和标志；COMPARE 只改变标志。':feedback }}</strong><button type="button" @click="reset">RESET TEST</button></aside>
    </div>
  </div>
</template>

<style scoped>
.alu-challenge{display:grid;grid-template-columns:minmax(260px,.62fr) minmax(0,1.38fr);gap:12px}.task-list,.challenge-console{border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.task-list{display:grid;align-content:start;gap:6px;padding:11px}.task-list article{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:9px;padding:9px;color:#5e6b62;border:1px solid #303c34;background:#0d130f}.task-list article>span{width:27px;height:27px;display:grid;place-items:center;border:1px solid #3b493f;font:800 7px/1 var(--font-mono)}.task-list article>div{display:grid;gap:5px}.task-list strong{color:#9fa79b;font:700 9px/1.2 var(--font-cn)}.task-list p{font:600 8px/1.4 var(--font-cn)}.task-list b{font:800 6px/1 var(--font-mono)}.task-list article.active{color:#dca64c;border-color:#8c6837;background:#18150d}.task-list article.done{color:#799574;border-color:#536b50}.task-list article.done>span{color:#17220f;background:#7d9d75}.challenge-console>header{min-height:55px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 13px;border-bottom:1px solid #303c34;background:#101611}.challenge-console header span,.challenge-select span,.challenge-live span{color:#617067;font:700 7px/1 var(--font-mono);letter-spacing:.08em}.challenge-console header strong{color:#c3c3b1;font:700 10px/1.2 var(--font-cn)}.challenge-select{display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:7px;padding:12px}.challenge-select>div{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}.challenge-select>div:first-child{grid-template-columns:repeat(4,1fr)}.challenge-select span{grid-column:1/-1}.challenge-select button{min-height:36px;color:#66736a;border:1px solid #344139;background:#0d130f;font:700 7px/1 var(--font-mono)}.challenge-select button.active{color:#211708;border-color:#dca64c;background:#ca903a}.challenge-select button b{display:block;font-size:5px}.challenge-live{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0 12px 12px}.challenge-live article{min-height:77px;display:grid;place-items:center;align-content:center;gap:7px;border:1px solid #344139;background:#0d130f;text-align:center}.challenge-live strong{color:#d5a149;font:800 11px/1 var(--font-mono)}.challenge-live small{color:#647168;font:700 6px/1 var(--font-mono)}.challenge-clock{width:calc(100% - 24px);display:flex;justify-content:space-between;margin:0 12px;padding:13px;color:#211708;border:1px solid #dfa84c;background:#ca903a}.challenge-clock span,.challenge-clock strong{font:800 8px/1 var(--font-mono)}.challenge-clock:disabled{opacity:.4}.challenge-console>aside{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:9px;margin:10px 12px 12px;padding:10px;color:#718078;border-left:3px solid #b17e3a;background:#15130d}.challenge-console aside>span{color:#dba54c;font:800 7px/1 var(--font-mono)}.challenge-console aside>strong{font:600 8px/1.5 var(--font-cn)}.challenge-console aside button{padding:7px;color:#9e776d;border:1px dashed #714d44;background:transparent;font:700 6px/1 var(--font-mono)}.challenge-console aside.complete{color:#9cb995;border-color:#75916e;background:#101810}.challenge-console aside.complete>span{color:#92b38a}@media(max-width:1000px){.alu-challenge{grid-template-columns:1fr}.challenge-select{grid-template-columns:1fr}}@media(max-width:650px){.challenge-live{grid-template-columns:repeat(2,1fr)}.challenge-console>aside{grid-template-columns:1fr}}
</style>
