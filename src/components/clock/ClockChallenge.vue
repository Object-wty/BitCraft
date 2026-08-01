<script setup lang="ts">
import { computed, ref } from 'vue'
import { bitsToDecimal, toggleBit } from '../../lib/binary'
import { captureRegister } from '../../lib/clock'
import type { BinaryState } from '../../lib/logicGates'

const dataBits = ref<BinaryState[]>([0, 0, 0, 0])
const storedBits = ref<BinaryState[]>([0, 0, 0, 0])
const step = ref(0)
const complete = computed(() => step.value >= 3)

function checkStep() {
  if (step.value === 0 && dataBits.value.join('') === '1010' && storedBits.value.join('') === '1010') step.value = 1
  else if (step.value === 1 && dataBits.value.join('') === '0101' && storedBits.value.join('') === '1010') step.value = 2
  else if (step.value === 2 && storedBits.value.join('') === '0101') step.value = 3
}

function toggleData(index: number) {
  dataBits.value = toggleBit(dataBits.value, index)
  checkStep()
}

function pulseClock() {
  storedBits.value = captureRegister(storedBits.value, dataBits.value, 0, 1).bits
  checkStep()
}

function reset() {
  dataBits.value = [0, 0, 0, 0]
  storedBits.value = [0, 0, 0, 0]
  step.value = 0
}
</script>

<template>
  <div class="clock-challenge" data-testid="clock-challenge">
    <div class="task-list">
      <div :class="{ active: step===0, done: step>0 }"><span>01</span><strong>准备 1010 并按 CLOCK</strong><p>让寄存器第一次保存十进制 10。</p></div>
      <i>→</i>
      <div :class="{ active: step===1, done: step>1 }"><span>02</span><strong>只把输入改成 0101</strong><p>先不要按 CLOCK，证明输出仍是 1010。</p></div>
      <i>→</i>
      <div :class="{ active: step===2, done: step>2 }"><span>03</span><strong>再次按 CLOCK</strong><p>让寄存器在新上升沿覆盖为 0101。</p></div>
    </div>

    <div class="challenge-machine">
      <div class="challenge-bits">
        <button v-for="(bit,index) in dataBits" :key="index" type="button" :class="{ on: bit===1 }" :aria-pressed="bit===1" :data-testid="`clock-challenge-bit-${index}`" @click="toggleData(index)"><span>D{{ 3-index }}</span><strong>{{ bit }}</strong></button>
      </div>
      <button type="button" class="pulse-button" data-testid="clock-challenge-pulse" @click="pulseClock"><span>CLOCK ↑</span><strong>采样四位 DATA</strong></button>
      <div class="challenge-output"><span>REGISTER Q</span><strong>{{ storedBits.join('') }}<sub>2</sub></strong><output>{{ bitsToDecimal(storedBits) }}<sub>10</sub></output></div>
      <button type="button" class="reset-button" @click="reset">重置任务</button>
    </div>

    <div class="challenge-feedback" :class="{ complete }" aria-live="polite" data-testid="clock-challenge-status">
      <template v-if="!complete"><span>STEP {{ step+1 }} / 3</span><strong>{{ ['把 1010 写入寄存器','改变输入，但不要产生上升沿','用新的上升沿覆盖旧值'][step] }}</strong><p>DATA={{ dataBits.join('') }}，REGISTER={{ storedBits.join('') }}</p></template>
      <template v-else><span>EDGE TEST PASSED</span><strong>输入可以一直变化，寄存器只在 CLOCK ↑ 的瞬间更新。</strong><p>这就是边沿触发器适合组织整台计算机节奏的原因。</p></template>
    </div>
  </div>
</template>

<style scoped>
.clock-challenge{padding:14px;border:1px solid #3c4a40;background:#090e0b;box-shadow:5px 5px 0 #050705}.task-list{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:stretch;gap:9px}.task-list>div{min-height:108px;display:grid;grid-template-columns:auto 1fr;align-content:center;gap:7px 10px;padding:12px;color:#69766d;border:1px solid #37443b;background:#0d130f}.task-list>div>span{grid-row:1/3;width:31px;height:31px;display:grid;place-items:center;border:1px solid #516057;font:800 8px/1 var(--font-mono)}.task-list strong{color:#bfc1af;font:700 10px/1.3 var(--font-cn)}.task-list p{font:600 9px/1.5 var(--font-cn)}.task-list>i{align-self:center;color:#8c6937;font:800 15px/1 var(--font-mono);font-style:normal}.task-list>div.active{color:#d5a44d;border-color:#916d39;background:#17140d}.task-list>div.done{color:#819c79;border-color:#62785d;background:#101810}.task-list>div.done>span{color:#172013;background:#7d9975}.challenge-machine{display:grid;grid-template-columns:1.5fr 1fr 1.2fr auto;gap:8px;margin-top:12px}.challenge-bits{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.challenge-bits button{min-height:78px;display:grid;place-items:center;align-content:center;gap:8px;color:#68756c;border:1px solid #354239;background:#0d130f}.challenge-bits span{font:700 7px/1 var(--font-mono)}.challenge-bits strong{font:800 19px/1 var(--font-mono)}.challenge-bits button.on{color:#e0aa4e;border-color:#8e6a38;background:#18150e}.pulse-button,.reset-button,.challenge-output{min-height:78px;display:grid;align-content:center;gap:8px;padding:11px}.pulse-button{color:#211708;border:1px solid #dda64b;background:#c9913c;text-align:left}.pulse-button span,.pulse-button small,.challenge-output span{font:700 8px/1 var(--font-mono)}.pulse-button strong{font:700 10px/1 var(--font-cn)}.challenge-output{grid-template-columns:1fr auto;align-items:center;color:#718078;border:1px solid #3b493f;background:#0d130f}.challenge-output strong{color:#dba74e;font:800 16px/1 var(--font-mono)}.challenge-output output{grid-row:1/3;grid-column:2;color:#9eba95;font:800 20px/1 var(--font-mono)}.reset-button{color:#9c7167;border:1px dashed #754e45;background:transparent;font:700 8px/1 var(--font-cn)}.challenge-feedback{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;margin-top:10px;padding:14px;color:#758279;border-left:4px solid #98703a;background:#101510}.challenge-feedback span{grid-row:1/3;color:#d8a34b;font:800 8px/1 var(--font-mono)}.challenge-feedback strong{color:#c5c2ad;font:700 11px/1.4 var(--font-cn)}.challenge-feedback p{font:600 9px/1.5 var(--font-cn)}.challenge-feedback.complete{border-color:#75906e;background:#101810}.challenge-feedback.complete span,.challenge-feedback.complete strong{color:#9ebb96}@media(max-width:850px){.task-list{grid-template-columns:1fr}.task-list>i{transform:rotate(90deg);text-align:center}.challenge-machine{grid-template-columns:1fr}}@media(max-width:480px){.challenge-bits{grid-template-columns:repeat(2,1fr)}}
</style>

