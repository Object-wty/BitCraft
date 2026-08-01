<script setup lang="ts">
import { computed, ref } from 'vue'
import { decimalToBits } from '../../lib/binary'
import { createMemory, formatHexByte, readMemory, writeMemory } from '../../lib/memoryArray'

const steps = [
  { title: '写入第一份数据', detail: '选择地址 3、准备 2A，然后按 WRITE。' },
  { title: '写入另一地址', detail: '选择地址 E、准备 C5，然后按 WRITE。' },
  { title: '返回读取旧值', detail: '只切换回地址 3，不要写入，确认仍能读到 2A。' },
  { title: '覆盖同一个地址', detail: '在地址 3 准备 FF，再按 WRITE 覆盖旧值。' },
  { title: '确认其他格未改变', detail: '切换回地址 E，确认它仍然保存 C5。' },
]

const memory = ref(createMemory())
const address = ref(0)
const dataValue = ref(0)
const step = ref(0)
const feedback = ref('先按任务提示设置地址与数据。')

const complete = computed(() => step.value >= steps.length)
const outputValue = computed(() => readMemory(memory.value, address.value))

function selectAddress(next: number) {
  address.value = next
  if (step.value === 2 && next === 3 && memory.value[3] === 0x2a) {
    step.value = 3
    feedback.value = '读取成功：没有再次写入，地址 3 仍然保存 2A。'
  } else if (step.value === 4 && next === 0xe && memory.value[0xe] === 0xc5) {
    step.value = 5
    feedback.value = '验证成功：覆盖地址 3 没有影响地址 E。'
  } else {
    feedback.value = `地址 ${next.toString(16).toUpperCase()} 当前读出 0x${formatHexByte(memory.value[next]!)}。`
  }
}

function writeByte() {
  memory.value = writeMemory(memory.value, address.value, dataValue.value)
  if (step.value === 0 && address.value === 3 && dataValue.value === 0x2a) {
    step.value = 1
    feedback.value = '第一份数据已保存：地址 3 = 2A。'
  } else if (step.value === 1 && address.value === 0xe && dataValue.value === 0xc5) {
    step.value = 2
    feedback.value = '地址 E = C5。现在只切换地址，验证地址 3 的旧值。'
  } else if (step.value === 3 && address.value === 3 && dataValue.value === 0xff) {
    step.value = 4
    feedback.value = '覆盖成功：地址 3 已从 2A 改为 FF。'
  } else {
    feedback.value = `已写入 0x${formatHexByte(dataValue.value)}，但这不是当前任务要求；可以继续尝试或重置。`
  }
}

function reset() {
  memory.value = createMemory()
  address.value = 0
  dataValue.value = 0
  step.value = 0
  feedback.value = '先按任务提示设置地址与数据。'
}
</script>

<template>
  <div class="memory-challenge" data-testid="memory-challenge">
    <div class="task-list">
      <article v-for="(item,index) in steps" :key="item.title" :class="{ active:step===index, done:step>index }"><span>{{ String(index+1).padStart(2,'0') }}</span><div><strong>{{ item.title }}</strong><p>{{ item.detail }}</p></div><b>{{ step>index ? 'DONE' : step===index ? 'NOW' : 'WAIT' }}</b></article>
    </div>

    <div class="challenge-console">
      <header><span>RANDOM ACCESS MISSION</span><strong>{{ complete ? '全部任务完成' : steps[step]!.title }}</strong></header>
      <div class="challenge-addresses"><span>ADDRESS</span><button v-for="index in 16" :key="index-1" type="button" :class="{ active:address===index-1 }" :data-testid="`challenge-address-${index-1}`" @click="selectAddress(index-1)">{{ (index-1).toString(16).toUpperCase() }}</button></div>
      <div class="challenge-data"><span>DATA IN</span><button v-for="value in [0x00,0x2a,0xc5,0xff]" :key="value" type="button" :class="{ active:dataValue===value }" :data-testid="`challenge-data-${formatHexByte(value)}`" @click="dataValue=value">0x{{ formatHexByte(value) }}</button></div>
      <div class="challenge-readout"><div><span>SELECTED ADDRESS</span><strong>0x{{ address.toString(16).toUpperCase() }}</strong></div><div><span>DATA IN</span><strong>0x{{ formatHexByte(dataValue) }}</strong></div><div><span>DATA OUT</span><strong>0x{{ formatHexByte(outputValue) }}</strong><small>{{ decimalToBits(outputValue,8).join('') }}</small></div></div>
      <button type="button" class="challenge-write" data-testid="challenge-write" :disabled="complete" @click="writeByte"><span>WRITE</span><strong>把 DATA IN 保存到地址 {{ address.toString(16).toUpperCase() }}</strong></button>
      <aside :class="{ complete }" aria-live="polite" data-testid="memory-challenge-status"><span>{{ complete ? 'MISSION COMPLETE' : `STEP ${step+1} / ${steps.length}` }}</span><strong>{{ complete ? '随机访问不是随机取值，而是通过地址直接找到任意一个字节。' : feedback }}</strong><button type="button" @click="reset">RESET TASK</button></aside>
    </div>
  </div>
</template>

<style scoped>
.memory-challenge{display:grid;grid-template-columns:minmax(250px,.55fr) minmax(0,1.45fr);gap:14px}.task-list,.challenge-console{border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.task-list{display:grid;align-content:start;gap:6px;padding:12px}.task-list article{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;padding:10px;color:#5e6b62;border:1px solid #303c34;background:#0c110e}.task-list article>span{width:28px;height:28px;display:grid;place-items:center;border:1px solid #3d4a40;font:800 7px/1 var(--font-mono)}.task-list article>div{display:grid;gap:5px}.task-list strong{color:#9da69a;font:700 9px/1.2 var(--font-cn)}.task-list p{font:600 8px/1.45 var(--font-cn)}.task-list b{font:800 6px/1 var(--font-mono)}.task-list article.active{color:#d3a049;border-color:#8e6937;background:#18150d}.task-list article.active strong{color:#e0c780}.task-list article.done{color:#76936f;border-color:#50684d}.task-list article.done>span{color:#1c270e;background:#7e9d75}.challenge-console>header{min-height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;border-bottom:1px solid #344139;background:#101611}.challenge-console header span,.challenge-addresses>span,.challenge-data>span,.challenge-readout span{color:#617067;font:700 8px/1 var(--font-mono);letter-spacing:.1em}.challenge-console header strong{color:#c6c5b2;font:700 11px/1.3 var(--font-cn)}.challenge-addresses,.challenge-data{display:grid;align-items:center;gap:5px;padding:12px 14px;border-bottom:1px solid #303c34}.challenge-addresses{grid-template-columns:auto repeat(16,1fr)}.challenge-data{grid-template-columns:1fr repeat(4,minmax(70px,.4fr))}.challenge-addresses button,.challenge-data button{min-height:36px;color:#6c796f;border:1px solid #344139;background:#0c110e;font:800 8px/1 var(--font-mono)}.challenge-addresses button.active,.challenge-data button.active{color:#211708;border-color:#dda64c;background:#cb913c}.challenge-readout{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding:14px}.challenge-readout>div{min-height:75px;display:grid;place-items:center;align-content:center;gap:7px;border:1px solid #354239;background:#0d130f}.challenge-readout strong{color:#d9a54c;font:800 17px/1 var(--font-mono)}.challenge-readout small{color:#708077;font:700 7px/1 var(--font-mono)}.challenge-write{width:calc(100% - 28px);display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 14px;padding:14px;color:#211708;border:1px solid #e0aa4e;background:#cb913c}.challenge-write:disabled{opacity:.38}.challenge-write span{font:900 9px/1 var(--font-mono)}.challenge-write strong{font:700 10px/1.3 var(--font-cn)}.challenge-console aside{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;margin:12px 14px 14px;padding:12px;color:#748178;border-left:3px solid #bd873b;background:#15130d}.challenge-console aside>span{color:#d9a34b;font:800 7px/1 var(--font-mono)}.challenge-console aside>strong{font:600 9px/1.5 var(--font-cn)}.challenge-console aside button{padding:7px;color:#9b746a;border:1px dashed #714d44;background:transparent;font:700 6px/1 var(--font-mono)}.challenge-console aside.complete{color:#9dbb95;border-color:#789770;background:#101810}.challenge-console aside.complete>span{color:#91b589}@media(max-width:1050px){.memory-challenge{grid-template-columns:1fr}.challenge-addresses{grid-template-columns:repeat(8,1fr)}.challenge-addresses>span{grid-column:1/-1}}@media(max-width:650px){.challenge-data,.challenge-readout{grid-template-columns:1fr}.challenge-data>span{grid-column:1}.challenge-console aside{grid-template-columns:1fr}.challenge-write{align-items:flex-start;flex-direction:column}}
</style>
