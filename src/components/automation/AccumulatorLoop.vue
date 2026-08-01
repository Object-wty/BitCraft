<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  adderBitsToNumber,
  numberToAdderBits,
  rippleAdd,
  toggleAdderBit,
} from '../../lib/adder'
import { formatHexByte } from '../../lib/memoryArray'

const accumulator = ref(0)
const dataValue = ref(3)
const history = ref<Array<{ before: number; operand: number; after: number; carry: number }>>([])

const dataBits = computed(() => numberToAdderBits(dataValue.value, 8))
const accumulatorBits = computed(() => numberToAdderBits(accumulator.value, 8))
const addition = computed(() => rippleAdd(accumulatorBits.value, dataBits.value))
const candidateValue = computed(() => adderBitsToNumber(addition.value.sumBits))
const rawTotal = computed(() => accumulator.value + dataValue.value)

function toggleData(index: number) {
  dataValue.value = adderBitsToNumber(toggleAdderBit(dataBits.value, index))
}

function addAndStore() {
  history.value = [...history.value, {
    before: accumulator.value,
    operand: dataValue.value,
    after: candidateValue.value,
    carry: addition.value.carryOut,
  }].slice(-5)
  accumulator.value = candidateValue.value
}

function clear() {
  accumulator.value = 0
  dataValue.value = 3
  history.value = []
}
</script>

<template>
  <div class="accumulator-loop" data-testid="accumulator-loop">
    <div class="loop-machine">
      <div class="data-module">
        <header><span>NEW DATA</span><strong>这次要加入的字节</strong></header>
        <div class="preset-row"><button v-for="value in [3,5,7,10,100,200]" :key="value" type="button" :class="{ active:dataValue===value }" :data-testid="`acc-preset-${value}`" @click="dataValue=value">{{ value }}<small>0x{{ formatHexByte(value) }}</small></button></div>
        <div class="bit-row"><button v-for="(bit,index) in dataBits" :key="index" type="button" :class="{ on:bit===1 }" :aria-pressed="bit===1" @click="toggleData(index)"><span>D{{ 7-index }}</span><strong>{{ bit }}</strong></button></div>
        <output>{{ dataValue }}<sub>10</sub> / 0x{{ formatHexByte(dataValue) }}</output>
      </div>

      <div class="flow-wire input"><span>INPUT B</span><i /></div>

      <div class="adder-module" :class="{ overflow:addition.carryOut===1 }"><span>8-BIT ADDER</span><strong>ACC + DATA</strong><p>{{ accumulator }} + {{ dataValue }} = {{ rawTotal }}</p><div><b>CARRY</b><i /><strong>{{ addition.carryOut }}</strong></div></div>

      <div class="flow-wire result"><span>COMBINATIONAL RESULT</span><i /></div>

      <div class="candidate-module"><span>ADDER OUTPUT</span><strong data-testid="acc-candidate">{{ candidateValue }}<sub>10</sub></strong><b>0x{{ formatHexByte(candidateValue) }}</b><small>输入一变，这里立即重新计算</small></div>

      <button type="button" class="store-clock" data-testid="acc-add-store" @click="addAndStore"><span>CLOCK ↑</span><strong>ADD &amp; STORE</strong><small>把实时结果保存进 ACC</small></button>

      <div class="acc-module"><header><span>ACCUMULATOR REGISTER</span><strong>过去保存的总和</strong></header><div class="acc-bits"><i v-for="(bit,index) in accumulatorBits" :key="index" :class="{ on:bit===1 }"><b>{{ bit }}</b></i></div><output data-testid="acc-value">{{ accumulator }}<sub>10</sub> / 0x{{ formatHexByte(accumulator) }}</output></div>

      <div class="feedback-wire"><span>FEEDBACK / ACC 再回到加法器 INPUT A</span><i /><b>↶</b></div>
    </div>

    <div class="accumulator-notes">
      <article><span>实时结果</span><strong>{{ rawTotal }} → 低 8 位 {{ candidateValue }}</strong><p>加法器没有记忆，输入改变时输出立刻改变。</p></article>
      <article><span>保存结果</span><strong>ACC = {{ accumulator }}</strong><p>只有按下 CLOCK ↑，寄存器才覆盖为新的总和。</p></article>
      <button type="button" @click="clear">CLEAR ACC</button>
    </div>

    <div class="acc-history"><span>RECENT ACCUMULATIONS</span><div v-if="history.length"><p v-for="(item,index) in history" :key="index"><b>{{ item.before }}</b><i>+</i><b>{{ item.operand }}</b><i>=</i><strong>{{ item.after }}</strong><small v-if="item.carry">CARRY 1</small></p></div><p v-else>依次选择 3、5、7 并按 ADD &amp; STORE，观察 ACC 从 0 变成 15。</p></div>
  </div>
</template>

<style scoped>
.accumulator-loop{border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.loop-machine{display:grid;grid-template-columns:minmax(260px,1.15fr) 70px minmax(150px,.7fr) 70px minmax(150px,.72fr);grid-template-rows:auto auto auto;align-items:center;gap:10px;padding:14px}.data-module,.adder-module,.candidate-module,.acc-module{min-width:0;border:1px solid #3a473e;background:#0d130f}.data-module{grid-row:1/3}.data-module header,.acc-module header{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:11px;border-bottom:1px solid #303c34}.data-module header span,.acc-module header span,.candidate-module>span,.accumulator-notes span,.acc-history>span{color:#617067;font:700 8px/1 var(--font-mono);letter-spacing:.1em}.data-module header strong,.acc-module header strong{color:#bfc2af;font:700 9px/1.3 var(--font-cn)}.preset-row{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;padding:10px}.preset-row button{display:grid;gap:5px;padding:8px 3px;color:#6e7b71;border:1px solid #344139;background:#090e0b;font:800 8px/1 var(--font-mono)}.preset-row button small{font-size:5px}.preset-row button.active{color:#211708;border-color:#daa44a;background:#c8903b}.bit-row,.acc-bits{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;padding:0 10px 10px}.bit-row button{min-height:52px;display:grid;place-items:center;gap:5px;color:#657269;border:1px solid #344139;background:#0a0f0c}.bit-row button.on{color:#e0a94d;border-color:#896638;background:#19160e}.bit-row span{font:700 5px/1 var(--font-mono)}.bit-row strong{font:800 11px/1 var(--font-mono)}.data-module>output{display:block;margin:0 10px 10px;padding:9px;color:#d7a34b;border:1px solid #354239;background:#080d0a;font:800 12px/1 var(--font-mono);text-align:right}.flow-wire{display:grid;gap:6px;color:#627067;text-align:center}.flow-wire span{font:700 6px/1 var(--font-mono)}.flow-wire i{height:4px;background:#725b37}.adder-module{min-height:155px;display:grid;place-items:center;align-content:center;gap:9px;color:#748178;border-width:4px;text-align:center}.adder-module>span,.adder-module>p,.adder-module b{font:700 7px/1.3 var(--font-mono)}.adder-module>strong{color:#d3c69b;font:800 13px/1 var(--font-mono)}.adder-module>div{display:flex;align-items:center;gap:7px}.adder-module>div i{width:17px;height:17px;border:3px solid #46534a;border-radius:50%;background:#263129}.adder-module.overflow{color:#df8d76;border-color:#8f5144;background:#19110f}.adder-module.overflow>div i{border-color:#e49a82;background:#ffb08e;box-shadow:0 0 10px rgba(255,159,129,.5)}.candidate-module{min-height:125px;display:grid;place-items:center;align-content:center;gap:8px;text-align:center}.candidate-module>strong{color:#dba64d;font:800 22px/1 var(--font-mono)}.candidate-module>b{color:#8faa87;font:800 11px/1 var(--font-mono)}.candidate-module>small{color:#59675e;font:600 7px/1.3 var(--font-cn)}.store-clock{grid-column:3/6;min-height:64px;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:6px 13px;padding:10px 16px;color:#211708;border:1px solid #e0aa4d;background:#cb913b;text-align:left}.store-clock span{grid-row:1/3;font:900 10px/1 var(--font-mono)}.store-clock strong{font:800 11px/1 var(--font-mono)}.store-clock small{font:700 8px/1.2 var(--font-cn)}.acc-module{grid-column:1/3}.acc-bits{padding-top:10px}.acc-bits i{height:34px;display:grid;place-items:center;color:#59675e;border:1px solid #344139;background:#172019;font-style:normal}.acc-bits i.on{color:#211708;border-color:#dba64d;background:#cc923c}.acc-bits b{font:800 7px/1 var(--font-mono)}.acc-module>output{display:block;padding:0 10px 10px;color:#d8a44b;font:800 13px/1 var(--font-mono);text-align:right}.feedback-wire{grid-column:3/6;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;color:#82a07a}.feedback-wire span{font:700 7px/1 var(--font-mono)}.feedback-wire i{height:3px;background:#74926d}.feedback-wire b{font-size:20px}.accumulator-notes{display:grid;grid-template-columns:1fr 1fr auto;gap:8px;padding:0 14px 14px}.accumulator-notes article{display:grid;gap:6px;padding:10px;color:#6f7c72;border:1px solid #344139;background:#0d130f}.accumulator-notes strong{color:#c2c4b1;font:700 10px/1.2 var(--font-cn)}.accumulator-notes p{font:600 8px/1.4 var(--font-cn)}.accumulator-notes button{padding:0 13px;color:#a0796f;border:1px dashed #704d44;background:#15100e;font:700 7px/1 var(--font-mono)}.acc-history{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px;padding:12px 14px;border-top:1px solid #303c34;background:#0b100d}.acc-history>div{display:flex;gap:5px;flex-wrap:wrap}.acc-history p{color:#6f7c72;font:600 8px/1.4 var(--font-cn)}.acc-history>div p{display:flex;align-items:center;gap:5px;padding:7px;border:1px solid #344139;background:#0d130f}.acc-history b,.acc-history strong{font:800 8px/1 var(--font-mono)}.acc-history strong{color:#dca64c}.acc-history i{font-style:normal}.acc-history small{color:#dd8973;font:700 5px/1 var(--font-mono)}@media(max-width:1000px){.loop-machine{grid-template-columns:1fr;grid-template-rows:auto}.data-module,.store-clock,.acc-module,.feedback-wire{grid-column:1;grid-row:auto}.flow-wire i{width:4px;height:18px;justify-self:center}.store-clock{grid-template-columns:auto 1fr}.accumulator-notes{grid-template-columns:1fr}.accumulator-notes button{min-height:40px}}@media(max-width:650px){.preset-row{grid-template-columns:repeat(3,1fr)}.bit-row,.acc-bits{overflow-x:auto;grid-template-columns:repeat(8,minmax(45px,1fr))}.acc-history{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.adder-module.overflow>div i{box-shadow:none}}
</style>
