<script setup lang="ts">
import { computed, ref } from 'vue'
import { evaluateAlu, type AluOperation } from '../../lib/alu'
import { decimalToBits } from '../../lib/binary'
import { formatHexByte } from '../../lib/memoryArray'

const inputA = ref(0xaa)
const inputB = ref(0x0f)
const operation = ref<AluOperation>('and')

const result = computed(() => evaluateAlu(operation.value, inputA.value, inputB.value))
const bitsA = computed(() => decimalToBits(inputA.value, 8))
const bitsB = computed(() => decimalToBits(inputB.value, 8))
const resultBits = computed(() => decimalToBits(result.value.result, 8))
const logicOperations: AluOperation[] = ['and', 'xor', 'or']
const labels: Record<string, string> = { and: 'AND / 按位与', xor: 'XOR / 按位异或', or: 'OR / 按位或' }
</script>

<template>
  <div class="byte-logic" data-testid="byte-logic-lab">
    <div class="logic-controls">
      <div class="value-presets"><span>INPUT A</span><strong>0x{{ formatHexByte(inputA) }}</strong><div><button v-for="value in [0x00,0x0f,0x55,0xaa,0xf0,0xff]" :key="value" type="button" :class="{ active:inputA===value }" @click="inputA=value">{{ formatHexByte(value) }}</button></div></div>
      <div class="operation-select"><span>LOGIC OPERATION</span><button v-for="item in logicOperations" :key="item" type="button" :class="{ active:operation===item }" :data-testid="`byte-logic-${item}`" @click="operation=item">{{ labels[item] }}</button></div>
      <div class="value-presets"><span>INPUT B</span><strong>0x{{ formatHexByte(inputB) }}</strong><div><button v-for="value in [0x00,0x0f,0x55,0xaa,0xf0,0xff]" :key="value" type="button" :class="{ active:inputB===value }" @click="inputB=value">{{ formatHexByte(value) }}</button></div></div>
    </div>

    <div class="bitwise-board">
      <header><span>8 PARALLEL ONE-BIT GATES</span><strong>每一列互不影响，同时计算</strong></header>
      <div class="bit-columns"><article v-for="(_,index) in bitsA" :key="index" :class="{ on:resultBits[index]===1 }"><header><span>BIT {{ 7-index }}</span><strong>{{ 2 ** (7-index) }}</strong></header><div class="input-bit"><span>A{{ 7-index }}</span><b>{{ bitsA[index] }}</b></div><i>↓</i><div class="gate-box"><span>{{ operation.toUpperCase() }}</span><strong>{{ bitsA[index] }} {{ operation.toUpperCase() }} {{ bitsB[index] }}</strong></div><i>↑</i><div class="input-bit"><span>B{{ 7-index }}</span><b>{{ bitsB[index] }}</b></div><div class="result-lamp"><i /><strong>{{ resultBits[index] }}</strong></div></article></div>
    </div>

    <div class="logic-result"><div><span>A</span><strong>{{ bitsA.join('') }}</strong><b>0x{{ formatHexByte(inputA) }}</b></div><i>{{ operation.toUpperCase() }}</i><div><span>B</span><strong>{{ bitsB.join('') }}</strong><b>0x{{ formatHexByte(inputB) }}</b></div><i>=</i><div class="selected"><span>RESULT</span><strong>{{ resultBits.join('') }}</strong><b data-testid="byte-logic-result">0x{{ formatHexByte(result.result) }}</b></div></div>
    <aside><strong>不是把两个数字当成整体判断</strong><span>ALU 同时复制 8 个相同的逻辑门：A7 只和 B7 运算，A6 只和 B6 运算，一直到最低位。</span></aside>
  </div>
</template>

<style scoped>
.byte-logic{border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.logic-controls{display:grid;grid-template-columns:1fr .8fr 1fr;gap:9px;padding:14px;border-bottom:1px solid #303c34;background:#080d0a}.value-presets,.operation-select{display:grid;gap:8px;padding:10px;color:#657269;border:1px solid #354239;background:#0d130f}.value-presets>span,.operation-select>span,.bitwise-board>header span,.logic-result span{color:#617067;font:700 7px/1 var(--font-mono);letter-spacing:.08em}.value-presets>strong{color:#d8a44b;font:800 16px/1 var(--font-mono)}.value-presets>div{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}.value-presets button,.operation-select button{min-height:31px;color:#68766c;border:1px solid #344139;background:#090e0b;font:700 7px/1 var(--font-mono)}.value-presets button.active,.operation-select button.active{color:#211708;border-color:#dca64c;background:#c9913b}.operation-select{grid-template-columns:1fr}.operation-select>span{grid-column:1}.bitwise-board{padding:14px;overflow-x:auto}.bitwise-board>header{min-width:850px;display:flex;justify-content:space-between;padding-bottom:10px}.bitwise-board header strong{color:#bfc1af;font:700 9px/1.2 var(--font-cn)}.bit-columns{min-width:850px;display:grid;grid-template-columns:repeat(8,1fr);gap:7px}.bit-columns article{display:grid;gap:6px;padding:8px;color:#5f6d63;border:1px solid #344139;background:#0c110e}.bit-columns article>header{display:flex;justify-content:space-between;font:700 6px/1 var(--font-mono)}.input-bit{display:flex;align-items:center;justify-content:space-between;padding:7px;border:1px solid #303c34;background:#111712}.input-bit span,.input-bit b{font:800 7px/1 var(--font-mono)}.bit-columns article>i{color:#765b35;font-style:normal;text-align:center}.gate-box{min-height:67px;display:grid;place-items:center;align-content:center;gap:7px;border:3px solid #4e5b52;background:#101611}.gate-box span{color:#d0a04a;font:800 9px/1 var(--font-mono)}.gate-box strong{font:700 6px/1 var(--font-mono)}.result-lamp{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:7px;padding:7px;border:1px solid #344139;background:#111712}.result-lamp i{width:23px;height:23px;border:4px solid #46534a;border-radius:50%;background:#263129}.result-lamp strong{font:800 12px/1 var(--font-mono)}.bit-columns article.on{color:#dda64c;border-color:#886637;background:#18150d}.bit-columns article.on .result-lamp i{border-color:#e5b055;background:#ffe08a;box-shadow:0 0 10px rgba(255,216,119,.45)}.logic-result{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:center;gap:9px;margin:0 14px;padding:11px;border:1px solid #354239;background:#0d130f}.logic-result>div{display:grid;place-items:center;gap:6px}.logic-result strong{color:#bfc1ae;font:800 10px/1 var(--font-mono)}.logic-result b{color:#d7a34b;font:800 14px/1 var(--font-mono)}.logic-result>i{color:#8c6938;font:800 9px/1 var(--font-mono);font-style:normal}.logic-result .selected{padding:8px;border:1px solid #866437;background:#18150d}.byte-logic>aside{display:flex;gap:9px;margin:12px 14px 14px;padding:10px;color:#718078;border-left:3px solid #799471;background:#101510;font:600 8px/1.5 var(--font-cn)}.byte-logic>aside strong{color:#a9bda3;white-space:nowrap}@media(max-width:850px){.logic-controls{grid-template-columns:1fr}.logic-result{grid-template-columns:1fr}.logic-result>i{transform:rotate(90deg);text-align:center}}@media(max-width:650px){.value-presets>div{grid-template-columns:repeat(3,1fr)}.byte-logic>aside{display:grid}}@media(prefers-reduced-motion:reduce){.bit-columns article.on .result-lamp i{box-shadow:none}}
</style>
