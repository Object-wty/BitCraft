<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  createAccumulatorMachine,
  stepAccumulatorMachine,
  type MachineTrace,
} from '../../lib/automation'
import { formatHexByte, readMemory } from '../../lib/memoryArray'

const machine = ref(createAccumulatorMachine())
const traces = ref<MachineTrace[]>([])

const operand = computed(() => readMemory(machine.value.memory, machine.value.address))
const nextAction = computed(() => {
  if (machine.value.phase === 'halted') return 'HALTED'
  if (machine.value.phase === 'advance') return 'PC_INC'
  return operand.value === 0 ? 'MEM_WRITE + HALT' : 'ACC_WRITE'
})
const phaseBit = computed(() => machine.value.phase === 'advance' ? 1 : 0)

function clock() {
  const result = stepAccumulatorMachine(machine.value)
  if (result.event === 'noop') return
  machine.value = result.state
  traces.value = [...traces.value, result.trace].slice(-7)
}

function reset() {
  machine.value = createAccumulatorMachine()
  traces.value = []
}
</script>

<template>
  <div class="control-sequencer" data-testid="control-sequencer">
    <div class="sequencer-machine">
      <button type="button" class="master-clock" data-testid="sequencer-clock" :disabled="machine.phase==='halted'" @click="clock"><span>MASTER CLOCK</span><strong>CLOCK ↑</strong><small>一只总时钟</small></button>
      <i>→</i>
      <div class="phase-flipflop" :class="{ high:phaseBit===1 }"><span>CONTROL FLIP-FLOP</span><strong>Q={{ phaseBit }}</strong><div><b>0</b><i><em /></i><b>1</b></div><small>{{ phaseBit===0 ? 'ACCUMULATE SIDE' : 'ADVANCE SIDE' }}</small></div>
      <i>→</i>
      <div class="zero-detector" :class="{ zero:operand===0 }"><span>ZERO DETECTOR</span><strong>MEM={{ formatHexByte(operand) }}</strong><small>{{ operand===0 ? 'ZERO=1 / 改为写回并停机' : 'ZERO=0 / 正常累加' }}</small></div>
      <i>→</i>
      <div class="pulse-output"><span>NEXT CONTROL PULSE</span><strong data-testid="sequencer-action">{{ nextAction }}</strong><small>只有这一组控制线会在下一拍有效</small></div>
    </div>

    <div class="phase-explanation">
      <article :class="{ active:machine.phase==='accumulate' && operand!==0 }"><span>Q=0 / ZERO=0</span><strong>ACC_WRITE = 1</strong><p>将 ACC + 当前内存字节保存回 ACC。</p></article>
      <article :class="{ active:machine.phase==='advance' }"><span>Q=1</span><strong>PC_INC = 1</strong><p>只让地址计数器前进，然后 Q 回到 0。</p></article>
      <article :class="{ active:machine.phase==='accumulate' && operand===0 }"><span>Q=0 / ZERO=1</span><strong>MEM_WRITE + HALT</strong><p>结束标记覆盖普通累加脉冲。</p></article>
    </div>

    <div class="sequencer-readout"><div><span>CLOCK</span><strong>{{ machine.clockCount }}</strong></div><div><span>PC</span><strong>{{ machine.address }}</strong></div><div><span>MEMORY[PC]</span><strong>0x{{ formatHexByte(operand) }}</strong></div><div><span>ACC</span><strong>{{ machine.accumulator }}</strong></div><button type="button" @click="reset">RESET</button></div>

    <div class="pulse-trace"><span>PULSE HISTORY</span><div><p v-for="trace in traces" :key="trace.clock" :class="trace.event"><b>#{{ trace.clock }}</b><strong>{{ trace.event.toUpperCase() }}</strong><small>A={{ trace.address }} / ACC {{ trace.accumulatorBefore }}→{{ trace.accumulatorAfter }}</small></p><p v-if="!traces.length" class="empty">按 CLOCK，观察控制触发器怎样轮流发出 ACC_WRITE 和 PC_INC。</p></div></div>
  </div>
</template>

<style scoped>
.control-sequencer{border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.sequencer-machine{display:grid;grid-template-columns:1fr auto 1fr auto 1fr auto 1.2fr;align-items:center;gap:9px;padding:14px;border-bottom:1px solid #303c34;background:#080d0a}.sequencer-machine>i{color:#8d6938;font:800 13px/1 var(--font-mono);font-style:normal}.master-clock,.phase-flipflop,.zero-detector,.pulse-output{min-height:130px;display:grid;place-items:center;align-content:center;gap:9px;color:#68766c;border:3px solid #4c5950;background:#0e140f;text-align:center}.master-clock{color:#211708;border-color:#dca54b;background:#ca903a}.master-clock:disabled{opacity:.45}.master-clock span,.phase-flipflop span,.zero-detector span,.pulse-output span,.phase-explanation span,.sequencer-readout span,.pulse-trace>span{font:700 7px/1 var(--font-mono);letter-spacing:.08em}.master-clock strong,.phase-flipflop>strong,.zero-detector strong,.pulse-output strong{font:800 12px/1.2 var(--font-mono)}.master-clock small,.phase-flipflop small,.zero-detector small,.pulse-output small{font:600 7px/1.35 var(--font-cn)}.phase-flipflop>div{display:flex;align-items:center;gap:6px}.phase-flipflop>div>b{font:800 7px/1 var(--font-mono)}.phase-flipflop>div>i{width:45px;height:18px;display:flex;align-items:center;padding:2px;border:1px solid #566259;background:#172019}.phase-flipflop em{width:14px;height:14px;background:#7d8a80;transition:transform .16s ease}.phase-flipflop.high{color:#dba54c;border-color:#8e6938;background:#19160e}.phase-flipflop.high em{background:#dda64c;transform:translateX(25px)}.zero-detector.zero{color:#dc8873;border-color:#915247;background:#19110f}.pulse-output{color:#87a57f;border-color:#62785c}.pulse-output strong{color:#a7c49f}.phase-explanation{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:14px}.phase-explanation article{display:grid;gap:7px;padding:11px;color:#657269;border:1px solid #344139;background:#0d130f}.phase-explanation strong{color:#bfc1af;font:800 9px/1 var(--font-mono)}.phase-explanation p{font:600 8px/1.45 var(--font-cn)}.phase-explanation article.active{color:#dca64c;border-color:#8a6737;background:#18150d;box-shadow:inset 3px 0 #d49a42}.phase-explanation article.active strong{color:#e1c177}.sequencer-readout{display:grid;grid-template-columns:repeat(4,1fr) auto;gap:7px;padding:0 14px 14px}.sequencer-readout>div{display:grid;place-items:center;gap:7px;padding:9px;border:1px solid #354239;background:#0d130f}.sequencer-readout strong{color:#d7a34b;font:800 13px/1 var(--font-mono)}.sequencer-readout button{padding:0 12px;color:#9d766c;border:1px dashed #714d44;background:#15100e;font:700 7px/1 var(--font-mono)}.pulse-trace{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px;padding:12px 14px;border-top:1px solid #303c34;background:#0b100d}.pulse-trace>div{display:flex;gap:5px;overflow-x:auto}.pulse-trace p{min-width:120px;display:grid;gap:5px;padding:8px;color:#69766d;border:1px solid #344139;background:#0d130f}.pulse-trace p b,.pulse-trace p strong,.pulse-trace p small{font:700 6px/1.2 var(--font-mono)}.pulse-trace p strong{color:#d5a149}.pulse-trace p.store-halt{border-color:#6f9169}.pulse-trace p.empty{min-width:100%;font:600 8px/1.4 var(--font-cn)}@media(max-width:1000px){.sequencer-machine{grid-template-columns:1fr}.sequencer-machine>i{transform:rotate(90deg);text-align:center}.phase-explanation{grid-template-columns:1fr}}@media(max-width:650px){.sequencer-readout{grid-template-columns:repeat(2,1fr)}.sequencer-readout button{min-height:38px}.pulse-trace{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.phase-flipflop em{transition:none}}
</style>
