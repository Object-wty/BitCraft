<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  createAccumulatorMachine,
  DEFAULT_AUTOMATION_PROGRAM,
  resetAccumulatorMachine,
  stepAccumulatorMachine,
  type MachineTrace,
} from '../../lib/automation'
import { decimalToBits } from '../../lib/binary'
import { formatHexByte, parseHexByte, readMemory } from '../../lib/memoryArray'

type MachineSpeed = 'slow' | 'standard' | 'fast'

const speedDurations: Record<MachineSpeed, number> = {
  slow: 800,
  standard: 440,
  fast: 180,
}
const speeds: MachineSpeed[] = ['slow', 'standard', 'fast']

const machine = ref(createAccumulatorMachine())
const programSnapshot = ref([...DEFAULT_AUTOMATION_PROGRAM])
const traces = ref<MachineTrace[]>([])
const running = ref(false)
const speed = ref<MachineSpeed>('standard')
const status = ref('默认程序已装入。按 CLOCK 单步观察，或启动自动运行。')
const inputError = ref('')
let timer: ReturnType<typeof setInterval> | undefined

const operand = computed(() => readMemory(machine.value.memory, machine.value.address))
const candidate = computed(() => (machine.value.accumulator + operand.value) & 0xff)
const candidateCarry = computed(() => machine.value.accumulator + operand.value > 0xff ? 1 : 0)
const lastTrace = computed(() => traces.value.at(-1) ?? null)
const nextAction = computed(() => {
  if (machine.value.phase === 'halted') return 'HALTED'
  if (machine.value.phase === 'advance') return 'PC_INC'
  return operand.value === 0 ? 'MEM_WRITE + HALT' : 'ACC_WRITE'
})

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
  traces.value = [...traces.value, result.trace].slice(-10)

  if (result.event === 'accumulate') status.value = `ACC_WRITE：${result.trace.accumulatorBefore} + ${result.trace.operand} → ACC=${result.trace.accumulatorAfter}。`
  if (result.event === 'advance') status.value = `PC_INC：地址从 ${result.trace.address} 前进到 ${result.state.address}。`
  if (result.event === 'store-halt') status.value = `检测到 00：结果 0x${formatHexByte(result.state.accumulator)} 已写入地址 ${result.state.address.toString(16).toUpperCase()}，机器停机。`
  if (result.event === 'fault') status.value = '机器已经走到地址 F，但没有找到 00 结束标记，已安全停机。'

  if (result.state.phase === 'halted') stop()
}

function start() {
  if (machine.value.phase === 'halted') replay()
  stop()
  running.value = true
  timer = setInterval(step, speedDurations[speed.value])
}

function toggleRun() {
  if (running.value) stop()
  else start()
}

function setSpeed(next: MachineSpeed) {
  speed.value = next
  if (running.value) start()
}

function resetMachine() {
  stop()
  machine.value = resetAccumulatorMachine(machine.value.memory)
  traces.value = []
  status.value = '机器状态已重置；内存保持原样。若结束位置已被结果覆盖，请使用 REPLAY。'
}

function replay() {
  stop()
  machine.value = createAccumulatorMachine(programSnapshot.value)
  traces.value = []
  status.value = '已恢复本次运行开始前的内存，可以重新播放。'
}

function restoreProgram() {
  stop()
  programSnapshot.value = [...DEFAULT_AUTOMATION_PROGRAM]
  machine.value = createAccumulatorMachine(programSnapshot.value)
  traces.value = []
  inputError.value = ''
  status.value = '默认程序 03 05 07 00 已恢复。'
}

function editMemory(index: number, raw: string) {
  stop()
  const parsed = parseHexByte(raw)
  if (parsed.value === null) {
    inputError.value = `地址 ${index.toString(16).toUpperCase()}：${parsed.error}`
    return
  }
  const next = [...machine.value.memory]
  next[index] = parsed.value
  programSnapshot.value = [...next]
  machine.value = createAccumulatorMachine(next)
  traces.value = []
  inputError.value = ''
  status.value = `地址 ${index.toString(16).toUpperCase()} 已改为 0x${formatHexByte(parsed.value)}；机器已回到初始状态。`
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="automatic-machine" data-testid="automatic-machine">
    <header class="machine-header"><div><span>AUTOMATED ACCUMULATING ADDER</span><strong>RAM + PC + ADDER + ACC + CONTROL</strong></div><div><b>{{ machine.clockCount }} CLOCKS</b><span :class="{ running }">{{ running ? 'RUNNING' : machine.phase==='halted' ? 'HALTED' : 'READY' }}</span></div></header>

    <div class="machine-layout">
      <div class="machine-memory">
        <header><div><span>16-BYTE MEMORY</span><strong>点击输入框可以修改程序字节</strong></div><b>PC → {{ machine.address.toString(16).toUpperCase() }}</b></header>
        <div class="memory-editor"><label v-for="(byte,index) in machine.memory" :key="index" :class="{ selected:machine.address===index, written:lastTrace?.signals.memoryWrite===1 && lastTrace.address===index }"><span>ADDR {{ index.toString(16).toUpperCase() }}</span><input :value="formatHexByte(byte)" maxlength="4" :aria-label="`地址 ${index.toString(16).toUpperCase()} 的字节`" :data-testid="`machine-memory-${index}`" @change="editMemory(index,($event.target as HTMLInputElement).value)" /><small>{{ machine.address===index ? 'SELECTED' : 'BYTE' }}</small></label></div>
        <p v-if="inputError" class="input-error" role="status">{{ inputError }}</p>
        <aside><strong>00 是结束标记</strong><span>机器在第一个 00 处写入总和并停机；这是本章简化机器的约定。</span></aside>
      </div>

      <div class="machine-core">
        <div class="address-path" :class="{ active:lastTrace?.signals.pcIncrement===1 }"><div><span>PROGRAM COUNTER</span><strong data-testid="machine-pc">PC={{ machine.address }}</strong><small>{{ decimalToBits(machine.address,4).join('') }}</small></div><i /><b>ADDRESS BUS × 4</b></div>

        <div class="data-path" :class="{ active:machine.phase==='accumulate' }"><b>MEMORY DATA OUT</b><i /><div><span>OPERAND</span><strong>0x{{ formatHexByte(operand) }}</strong><small>{{ operand }}<sub>10</sub></small></div></div>

        <div class="calculation-path">
          <div class="acc-box" :class="{ active:lastTrace?.signals.accWrite===1 }"><span>ACC REGISTER</span><strong data-testid="machine-acc">0x{{ formatHexByte(machine.accumulator) }}</strong><b>{{ machine.accumulator }}<sub>10</sub></b><small>{{ decimalToBits(machine.accumulator,8).join('') }}</small></div>
          <i>+</i>
          <div class="operand-box"><span>MEMORY[PC]</span><strong>0x{{ formatHexByte(operand) }}</strong><b>{{ operand }}<sub>10</sub></b></div>
          <i>→</i>
          <div class="adder-box"><span>8-BIT ADDER</span><strong>{{ candidate }}<sub>10</sub></strong><b>0x{{ formatHexByte(candidate) }}</b><small>实时结果</small></div>
          <i>→</i>
          <div class="carry-box" :class="{ on:candidateCarry===1 || machine.carry===1 }"><span>CARRY</span><i /><strong>{{ candidateCarry }}</strong></div>
        </div>

        <div class="feedback-path"><span>ADDER OUTPUT</span><i /><strong>ACC_WRITE 时保存，再反馈到加法器</strong><i /></div>

        <div class="control-unit">
          <header><span>CONTROL UNIT</span><strong>下一拍只发出需要的控制信号</strong><b data-testid="machine-phase">{{ machine.phase.toUpperCase() }}</b></header>
          <div class="phase-state"><article :class="{ active:machine.phase==='accumulate' }"><span>PHASE Q=0</span><strong>ACCUMULATE</strong></article><i>⇄</i><article :class="{ active:machine.phase==='advance' }"><span>PHASE Q=1</span><strong>ADVANCE</strong></article><div :class="{ active:operand===0 && machine.phase==='accumulate' }"><span>ZERO DETECTOR</span><strong>{{ operand===0 ? 'ZERO=1' : 'ZERO=0' }}</strong></div></div>
          <div class="signal-lamps"><p :class="{ on:nextAction==='ACC_WRITE' }"><i /><span>ACC_WRITE</span><strong>{{ nextAction==='ACC_WRITE' ? 1:0 }}</strong></p><p :class="{ on:nextAction==='PC_INC' }"><i /><span>PC_INC</span><strong>{{ nextAction==='PC_INC' ? 1:0 }}</strong></p><p :class="{ on:nextAction==='MEM_WRITE + HALT' }"><i /><span>MEM_WRITE</span><strong>{{ nextAction==='MEM_WRITE + HALT' ? 1:0 }}</strong></p><p :class="{ on:nextAction==='MEM_WRITE + HALT' || nextAction==='HALTED' }"><i /><span>HALT</span><strong>{{ nextAction==='MEM_WRITE + HALT' || nextAction==='HALTED' ? 1:0 }}</strong></p></div>
        </div>
      </div>
    </div>

    <div class="machine-controls">
      <button type="button" class="clock" data-testid="machine-step" :disabled="machine.phase==='halted' || running" @click="step"><span>CLOCK ↑</span><strong>单步执行</strong><small>NEXT: {{ nextAction }}</small></button>
      <button type="button" :class="{ active:running }" data-testid="machine-run" @click="toggleRun"><span>AUTO</span><strong>{{ running ? '暂停运行' : '自动运行' }}</strong><small>{{ running ? '下一拍前可暂停' : '按阶段连续发脉冲' }}</small></button>
      <button type="button" data-testid="machine-replay" @click="replay"><span>REPLAY</span><strong>重新播放</strong><small>恢复运行前内存</small></button>
      <button type="button" class="reset" data-testid="machine-reset" @click="resetMachine"><span>RESET MACHINE</span><strong>只清 PC / ACC</strong><small>不修改当前内存</small></button>
      <button type="button" class="restore" data-testid="machine-restore" @click="restoreProgram"><span>RESTORE PROGRAM</span><strong>恢复 03 05 07 00</strong><small>同时重置机器</small></button>
      <div class="speed-buttons"><button v-for="item in speeds" :key="item" type="button" :class="{ active:speed===item }" @click="setSpeed(item)">{{ {slow:'慢',standard:'标准',fast:'快'}[item] }}</button></div>
    </div>

    <aside class="machine-status" :class="machine.haltReason ?? ''" aria-live="polite" data-testid="machine-status"><strong>{{ machine.haltReason==='complete' ? 'COMPLETE' : machine.haltReason==='missing-sentinel' ? 'FAULT' : 'STATUS' }}</strong><span>{{ status }}</span></aside>

    <div class="trace-log"><header><span>LAST 10 CLOCK EVENTS</span><strong>每一拍的地址、操作数、ACC 和控制脉冲</strong></header><div class="trace-table"><div class="trace-head"><span>#</span><span>EVENT</span><span>ADDR</span><span>OPERAND</span><span>ACC BEFORE</span><span>ACC AFTER</span><span>CONTROL</span></div><div v-for="trace in traces" :key="trace.clock" :class="trace.event"><b>{{ trace.clock }}</b><strong>{{ trace.event.toUpperCase() }}</strong><span>{{ trace.address.toString(16).toUpperCase() }}</span><span>{{ formatHexByte(trace.operand) }}</span><span>{{ formatHexByte(trace.accumulatorBefore) }}</span><span>{{ formatHexByte(trace.accumulatorAfter) }}</span><small>{{ trace.signals.accWrite ? 'ACC_WRITE' : trace.signals.pcIncrement ? 'PC_INC' : trace.signals.memoryWrite ? 'MEM_WRITE + HALT' : 'HALT' }}</small></div><p v-if="!traces.length">还没有时钟事件。</p></div></div>
  </div>
</template>

<style scoped>
.automatic-machine{border:1px solid #3c4a40;background:#080d0a;box-shadow:5px 5px 0 #050705}.machine-header{min-height:64px;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:0 15px;border-bottom:1px solid #344139;background:#101611}.machine-header>div:first-child{display:grid;gap:7px}.machine-header span,.machine-memory header span,.address-path span,.data-path span,.calculation-path span,.control-unit header span,.phase-state span,.machine-controls span,.trace-log header span{color:#617067;font:700 7px/1 var(--font-mono);letter-spacing:.09em}.machine-header strong{color:#c6c5b2;font:700 11px/1.2 var(--font-cn)}.machine-header>div:last-child{display:flex;align-items:center;gap:7px}.machine-header b,.machine-header>div:last-child span{padding:7px;color:#d5a149;border:1px solid #765a34;background:#18150d;font:800 7px/1 var(--font-mono)}.machine-header>div:last-child span.running{color:#9fc097;border-color:#5d7857;background:#101810}.machine-layout{display:grid;grid-template-columns:minmax(300px,.72fr) minmax(0,1.28fr);gap:12px;padding:14px}.machine-memory,.machine-core{min-width:0;border:1px solid #354239;background:#0b100d}.machine-memory>header{display:flex;align-items:center;justify-content:space-between;padding:11px;border-bottom:1px solid #303c34}.machine-memory header>div{display:grid;gap:6px}.machine-memory header strong{color:#b9bdac;font:700 8px/1.2 var(--font-cn)}.machine-memory header>b{padding:6px;color:#d6a249;border:1px solid #735932;font:800 7px/1 var(--font-mono)}.memory-editor{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:10px}.memory-editor label{display:grid;grid-template-columns:1fr auto;gap:5px;padding:7px;color:#5f6c63;border:1px solid #344139;background:#090e0b}.memory-editor label>span,.memory-editor small{font:700 5px/1 var(--font-mono)}.memory-editor input{grid-row:1/3;grid-column:2;width:42px;min-height:31px;padding:0 4px;color:#bfc1ae;border:1px solid #3b493f;outline:none;background:#111712;font:800 10px/1 var(--font-mono);text-align:center}.memory-editor label.selected{color:#dba54c;border-color:#936d38;background:#18150d;box-shadow:inset 3px 0 #d29a42}.memory-editor label.selected input{color:#211708;border-color:#dca64c;background:#cb913c}.memory-editor label.written{outline:2px solid #87a77e;outline-offset:2px}.input-error{margin:0 10px 8px;padding:8px;color:#dc8974;border-left:3px solid #9b584a;background:#19100e;font:600 8px/1.4 var(--font-cn)}.machine-memory>aside{display:grid;gap:6px;margin:0 10px 10px;padding:10px;color:#718078;border-left:3px solid #b17d39;background:#15130d}.machine-memory aside strong{color:#dba54c;font:700 9px/1.2 var(--font-cn)}.machine-memory aside span{font:600 8px/1.45 var(--font-cn)}.machine-core{display:grid;align-content:start;gap:10px;padding:10px}.address-path,.data-path{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;color:#657269}.address-path>div,.data-path>div{display:grid;place-items:center;gap:5px;padding:8px;border:1px solid #354239;background:#0d130f}.address-path strong,.data-path strong{color:#d3a048;font:800 10px/1 var(--font-mono)}.address-path small,.data-path small,.address-path>b,.data-path>b{font:700 6px/1 var(--font-mono)}.address-path>i,.data-path>i{height:4px;background:#3b473f}.address-path.active>i,.data-path.active>i{background:#7d9975}.calculation-path{display:grid;grid-template-columns:1fr auto 1fr auto 1fr auto .55fr;align-items:center;gap:7px}.calculation-path>div{min-height:105px;display:grid;place-items:center;align-content:center;gap:7px;color:#68766c;border:3px solid #4d5a51;background:#0e140f;text-align:center}.calculation-path>i{color:#8f6b38;font:800 12px/1 var(--font-mono);font-style:normal}.calculation-path strong{color:#d2c79f;font:800 13px/1 var(--font-mono)}.calculation-path b,.calculation-path small{font:700 7px/1 var(--font-mono)}.calculation-path .acc-box.active{color:#dda64c;border-color:#916b38;background:#19160e}.adder-box{border-color:#70613f!important}.carry-box>i{width:25px;height:25px;border:4px solid #46534a;border-radius:50%;background:#263129}.carry-box.on{color:#df8c75!important;border-color:#905247!important;background:#19110f!important}.carry-box.on>i{border-color:#e49a82;background:#ffb08e;box-shadow:0 0 10px rgba(255,159,129,.45)}.feedback-path{display:grid;grid-template-columns:auto 1fr auto 1fr;align-items:center;gap:7px;color:#7f9d77}.feedback-path span,.feedback-path strong{font:700 6px/1 var(--font-mono)}.feedback-path i{height:3px;background:#71906a}.control-unit{border:1px solid #435248;background:#0d130f}.control-unit>header{display:grid;grid-template-columns:1fr 1fr auto;align-items:center;gap:8px;padding:10px;border-bottom:1px solid #344139}.control-unit header strong{color:#bfc1af;font:700 8px/1.2 var(--font-cn)}.control-unit header b{padding:6px;color:#dba54c;border:1px solid #71572f;font:800 7px/1 var(--font-mono)}.phase-state{display:grid;grid-template-columns:1fr auto 1fr 1fr;align-items:center;gap:6px;padding:9px}.phase-state article,.phase-state>div{min-height:52px;display:grid;place-items:center;align-content:center;gap:6px;color:#627067;border:1px solid #344139;background:#090e0b}.phase-state>i{color:#8e6938;font-style:normal}.phase-state strong{font:800 7px/1 var(--font-mono)}.phase-state .active{color:#dca64c;border-color:#8c6837;background:#18150d}.signal-lamps{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:0 9px 9px}.signal-lamps p{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:6px;padding:7px;color:#59675e;border:1px solid #303c34;background:#090e0b}.signal-lamps i{width:13px;height:13px;border:3px solid #46534a;border-radius:50%;background:#263129}.signal-lamps span,.signal-lamps strong{font:700 6px/1 var(--font-mono)}.signal-lamps p.on{color:#dda64c;border-color:#876537;background:#18150d}.signal-lamps p.on i{border-color:#dfab51;background:#ffe08a}.machine-controls{display:grid;grid-template-columns:1.1fr 1fr 1fr 1fr 1.2fr .8fr;gap:7px;padding:0 14px 14px}.machine-controls>button{min-height:68px;display:grid;align-content:center;gap:7px;padding:9px;color:#718078;border:1px solid #3a473e;background:#0d130f;text-align:left}.machine-controls>button span,.machine-controls>button small{font:700 6px/1.2 var(--font-mono)}.machine-controls>button strong{font:700 9px/1.2 var(--font-cn)}.machine-controls>button.clock{color:#211708;border-color:#dda64c;background:#ca903a}.machine-controls>button.active{color:#9cbb94;border-color:#607b5a;background:#101810}.machine-controls>button.reset,.machine-controls>button.restore{color:#a17970;border-style:dashed;border-color:#714d44;background:#15100e}.machine-controls>button.restore{color:#a99b70;border-color:#776839}.speed-buttons{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.speed-buttons button{color:#68766c;border:1px solid #344139;background:#0d130f;font:700 7px/1 var(--font-cn)}.speed-buttons button.active{color:#211708;border-color:#dca64c;background:#c9913b}.machine-status{display:flex;gap:9px;margin:0 14px 14px;padding:11px;color:#748178;border-left:3px solid #7d9874;background:#101510;font:600 9px/1.5 var(--font-cn)}.machine-status strong{color:#91b188;font:800 7px/1 var(--font-mono)}.machine-status.complete{border-color:#7d9e74}.machine-status.missing-sentinel{border-color:#a05b4c;background:#19100e}.machine-status.missing-sentinel strong{color:#df8b75}.trace-log{margin:0 14px 14px;border:1px solid #354239;background:#0b100d}.trace-log>header{display:flex;justify-content:space-between;padding:10px;border-bottom:1px solid #303c34}.trace-log header strong{color:#aeb5a6;font:700 8px/1.2 var(--font-cn)}.trace-table{overflow-x:auto}.trace-table>div{min-width:740px;display:grid;grid-template-columns:40px 1.1fr repeat(4,.7fr) 1.4fr;align-items:center;min-height:34px;border-bottom:1px solid #2f3a32;text-align:center}.trace-table .trace-head span{color:#5f6d63;font:700 6px/1 var(--font-mono)}.trace-table>div:not(.trace-head)>*{font:700 7px/1 var(--font-mono)}.trace-table>div:not(.trace-head)>strong{color:#d1a049}.trace-table>div.store-halt{color:#91af89;background:#101810}.trace-table>div.fault{color:#dd8974;background:#19100e}.trace-table>p{padding:12px;color:#657269;font:600 8px/1.4 var(--font-cn)}@media(max-width:1100px){.machine-layout{grid-template-columns:1fr}.machine-controls{grid-template-columns:repeat(3,1fr)}}@media(max-width:760px){.machine-header{align-items:flex-start;flex-direction:column;padding:13px}.machine-header>div:last-child{flex-wrap:wrap}.memory-editor{grid-template-columns:repeat(2,1fr)}.calculation-path{grid-template-columns:1fr}.calculation-path>i{transform:rotate(90deg);text-align:center}.phase-state,.signal-lamps{grid-template-columns:1fr}.phase-state>i{transform:rotate(90deg);text-align:center}.machine-controls{grid-template-columns:1fr}.speed-buttons{min-height:40px}.machine-status{display:grid}.trace-log>header{display:grid;gap:6px}}@media(prefers-reduced-motion:reduce){.carry-box.on>i{box-shadow:none}}
</style>
