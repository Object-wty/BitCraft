<script setup lang="ts">
import { computed, ref } from 'vue'
import { bitsToDecimal, decimalToBits, toggleBit } from '../../lib/binary'
import { captureRegister } from '../../lib/clock'
import type { BinaryState } from '../../lib/logicGates'

const inputBits = ref<BinaryState[]>(decimalToBits(42, 8))
const storedBits = ref<BinaryState[]>(Array<BinaryState>(8).fill(0))
const captureCount = ref(0)
const lastCapturedBits = ref<BinaryState[]>([...storedBits.value])

const inputValue = computed(() => bitsToDecimal(inputBits.value))
const storedValue = computed(() => bitsToDecimal(storedBits.value))
const pendingChanges = computed(() => inputBits.value.some((bit, index) => bit !== storedBits.value[index]))

function toggleInput(index: number) {
  inputBits.value = toggleBit(inputBits.value, index)
}

function loadPreset(value: number) {
  inputBits.value = decimalToBits(value, 8)
}

function clockPulse() {
  const result = captureRegister(storedBits.value, inputBits.value, 0, 1)
  storedBits.value = result.bits
  lastCapturedBits.value = [...result.bits]
  captureCount.value += 1
}

function clearRegister() {
  storedBits.value = Array<BinaryState>(8).fill(0)
  lastCapturedBits.value = [...storedBits.value]
  captureCount.value = 0
}
</script>

<template>
  <div class="byte-register" data-testid="byte-register">
    <header class="register-header">
      <div><span>8-BIT REGISTER</span><strong>8 个 D 触发器共用一条 CLOCK</strong></div>
      <div class="register-stats"><b>{{ captureCount }} 次写入</b><span>INPUT {{ inputValue }}</span><span>STORED {{ storedValue }}</span></div>
    </header>

    <div class="preset-bar">
      <div><span>INPUT PRESETS</span><strong>先准备数据，不会自动改变寄存器</strong></div>
      <button v-for="value in [42,85,170,255]" :key="value" type="button" :class="{ active: inputValue === value }" @click="loadPreset(value)">{{ value }}<small>{{ decimalToBits(value,8).join('') }}</small></button>
    </div>

    <div class="register-explainer">
      <div><span>现在的输入</span><strong>{{ inputBits.join('') }}<sub>2</sub> = {{ inputValue }}</strong></div>
      <i aria-hidden="true">等待 CLOCK ↑</i>
      <div><span>过去保存的输出</span><strong>{{ storedBits.join('') }}<sub>2</sub> = {{ storedValue }}</strong></div>
      <p :class="{ pending: pendingChanges }">{{ pendingChanges ? '输入已经改变，但还没有上升沿，所以输出保持旧值。' : '输入与保存结果相同；可以继续改变开关再按 CLOCK。' }}</p>
    </div>

    <div class="register-columns-wrap">
      <div class="clock-bus"><span>CLOCK BUS</span><i /><strong>一次 ↑ 同时送到 8 个触发器</strong></div>
      <div class="register-columns">
        <article v-for="(_, index) in inputBits" :key="index">
          <header><span>BIT {{ 7-index }}</span><strong>DFF{{ 7-index }}</strong></header>
          <button type="button" class="bit-switch" :class="{ on: inputBits[index] === 1 }" :aria-pressed="inputBits[index] === 1" :aria-label="`输入 D${7-index}，当前为 ${inputBits[index]}`" :data-testid="`register-input-${index}`" @click="toggleInput(index)"><span>D{{ 7-index }}</span><i><b /></i><strong>{{ inputBits[index] }}</strong></button>
          <div class="down-wire" aria-hidden="true"><i /><span>D{{ 7-index }} 进入</span></div>
          <div class="dff-box" :class="{ captured: lastCapturedBits[index] === 1 && storedBits[index] === 1 }"><span>D FLIP-FLOP</span><strong>&gt; ↑</strong><small>D={{ inputBits[index] }} / Q={{ storedBits[index] }}</small></div>
          <div class="output-lamp" :class="{ on: storedBits[index] === 1 }"><span>Q{{ 7-index }}</span><i /><strong>{{ storedBits[index] }}</strong></div>
        </article>
      </div>
    </div>

    <div class="register-controls">
      <button type="button" class="clock-button" data-testid="register-clock" @click="clockPulse"><span>CLOCK ↑</span><strong>同时写入 8 位</strong><small>{{ inputBits.join('') }} → REGISTER</small></button>
      <button type="button" class="clear-button" data-testid="register-clear" @click="clearRegister"><span>CLEAR</span><strong>清空保存值</strong><small>Q7…Q0 = 00000000</small></button>
      <div class="result-readout"><span>REGISTER OUTPUT</span><strong data-testid="register-output">{{ storedBits.join('') }}<sub>2</sub></strong><output>{{ storedValue }}<sub>10</sub></output></div>
    </div>
  </div>
</template>

<style scoped>
.byte-register{border:1px solid #3c4a40;background:#090e0b;box-shadow:5px 5px 0 #050705}.register-header{min-height:66px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:0 16px;border-bottom:1px solid #344139;background:#101611}.register-header>div:first-child{display:grid;gap:7px}.register-header span,.preset-bar span,.register-explainer span,.result-readout span{color:#5f6e63;font:700 8px/1 var(--font-mono);letter-spacing:.12em}.register-header strong{color:#c8c7b4;font:700 12px/1.3 var(--font-cn)}.register-stats{display:flex;align-items:center;gap:8px}.register-stats b{padding:7px 9px;color:#e1ad50;border:1px solid #7e5e31;background:#19150d;font:800 9px/1 var(--font-mono)}.register-stats span{letter-spacing:0}.preset-bar{display:grid;grid-template-columns:1fr repeat(4,auto);align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #303c34;background:#0d130f}.preset-bar>div{display:grid;gap:7px}.preset-bar strong{color:#bfc3b2;font:700 9px/1.3 var(--font-cn)}.preset-bar button{min-width:68px;display:grid;gap:5px;padding:9px;color:#718078;border:1px solid #3a473e;background:#090e0b;font:800 10px/1 var(--font-mono)}.preset-bar button small{color:#526057;font:700 6px/1 var(--font-mono)}.preset-bar button.active{color:#221707;border-color:#dca64b;background:#c98f39}.preset-bar button.active small{color:#543713}.register-explainer{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:14px;border-bottom:1px solid #303c34;background:#080d0a}.register-explainer>div{display:grid;gap:8px;padding:12px;color:#748178;border:1px solid #354239;background:#0d130f;text-align:center}.register-explainer strong{color:#d6a44c;font:800 15px/1 var(--font-mono)}.register-explainer>i{color:#8e6b39;font:800 8px/1.4 var(--font-cn);font-style:normal;text-align:center}.register-explainer>p{grid-column:1/-1;margin:0;padding:10px;color:#748178;border-left:3px solid #698263;background:#101510;font:600 9px/1.5 var(--font-cn);text-align:center}.register-explainer>p.pending{color:#d19d48;border-color:#a17437;background:#17140d}.register-columns-wrap{padding:14px;border-bottom:1px solid #303c34;background:#080d0a;overflow-x:auto}.clock-bus{min-width:900px;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;padding-bottom:11px;color:#66736a;font:700 7px/1 var(--font-mono)}.clock-bus i{height:3px;background:#bf893d;box-shadow:0 0 7px rgba(191,137,61,.4)}.clock-bus strong{color:#d39a42}.register-columns{min-width:900px;display:grid;grid-template-columns:repeat(8,minmax(96px,1fr));gap:12px}.register-columns article{display:grid;grid-template-rows:auto auto auto 1fr auto;gap:7px;padding:8px;border:1px solid #3c493f;background:#0b100d}.register-columns article>header{display:grid;place-items:center;gap:5px;padding:7px;border-bottom:1px dashed #354239}.register-columns header span{color:#657269;font:700 7px/1 var(--font-mono)}.register-columns header strong{color:#d3c494;font:800 9px/1 var(--font-mono)}.bit-switch{min-height:61px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:5px;padding:8px;color:#68756c;border:1px solid #38453c;background:#0d130f;text-align:left}.bit-switch:hover,.bit-switch:focus-visible{border-color:#916d38;outline:none}.bit-switch span{font:700 7px/1 var(--font-mono)}.bit-switch strong{font:800 16px/1 var(--font-mono)}.bit-switch>i{grid-row:1/3;grid-column:2;width:20px;height:37px;display:flex;align-items:flex-end;padding:3px;border:2px solid #4b584f;background:#171e19}.bit-switch>i b{width:100%;height:13px;background:#66736a;transition:transform .18s ease}.bit-switch.on{color:#e1ab50;border-color:#9b7237;background:#19160e}.bit-switch.on>i b{background:#e0a447;transform:translateY(-16px)}.down-wire{display:grid;place-items:center;gap:4px;color:#647168;font:600 6px/1 var(--font-cn)}.down-wire i{width:2px;height:14px;background:#8c6938}.dff-box{min-height:90px;display:grid;place-items:center;align-content:center;gap:7px;color:#657269;border:3px solid #515e55;background:#111712;text-align:center}.dff-box span,.dff-box small{font:700 6px/1.3 var(--font-mono)}.dff-box strong{color:#d6a34b;font:900 14px/1 var(--font-mono)}.dff-box.captured{border-color:#8a6939;background:#17140d}.output-lamp{display:grid;grid-template-columns:1fr auto;align-items:center;gap:5px;padding:8px;color:#657269;border:1px solid #354239;background:#0d130f}.output-lamp span{font:700 7px/1 var(--font-mono)}.output-lamp i{grid-row:1/3;grid-column:2;width:23px;height:23px;border:4px solid #47544b;border-radius:50%;background:#263129}.output-lamp strong{font:800 13px/1 var(--font-mono)}.output-lamp.on{color:#e2ad51;border-color:#856536}.output-lamp.on i{border-color:#e8b55b;background:#ffe08a;box-shadow:0 0 13px rgba(255,216,119,.6)}.register-controls{display:grid;grid-template-columns:1fr 1fr 1.2fr;gap:8px;padding:14px;background:#080d0a}.clock-button,.clear-button,.result-readout{min-height:88px;display:grid;align-content:center;gap:7px;padding:12px;text-align:left}.clock-button{color:#201608;border:1px solid #e0aa4e;background:#cd9139;box-shadow:3px 3px 0 #050705}.clear-button{color:#a17970;border:1px dashed #754e45;background:#15100e}.clock-button span,.clock-button small,.clear-button span,.clear-button small{font:700 8px/1 var(--font-mono)}.clock-button strong,.clear-button strong{font:700 11px/1.3 var(--font-cn)}.result-readout{grid-template-columns:1fr auto;align-items:center;color:#718078;border:1px solid #3b493f;background:#0d130f}.result-readout strong{color:#dba74e;font:800 17px/1 var(--font-mono)}.result-readout output{grid-row:1/3;grid-column:2;color:#9eba95;font:800 21px/1 var(--font-mono)}@media(max-width:850px){.register-header{align-items:flex-start;flex-direction:column;padding:14px}.register-stats{flex-wrap:wrap}.preset-bar{grid-template-columns:repeat(4,1fr)}.preset-bar>div{grid-column:1/-1}.register-explainer{grid-template-columns:1fr}.register-explainer>i{transform:rotate(90deg)}.register-explainer>p{grid-column:1}.register-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.bit-switch>i b{transition:none}.output-lamp.on i{box-shadow:none}}
</style>

