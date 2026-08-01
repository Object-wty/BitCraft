<script setup lang="ts">
import { computed, ref } from 'vue'
import { evaluateAlu, getAluOperationMeta, type AluOperation } from '../../lib/alu'
import { decimalToBits } from '../../lib/binary'
import type { BinaryState } from '../../lib/logicGates'
import { formatHexByte } from '../../lib/memoryArray'

const operation = ref<AluOperation>('sub')
const inputA = ref(5)
const inputB = ref(3)
const carryIn = ref<BinaryState>(0)
const arithmeticOperations: AluOperation[] = ['add', 'adc', 'sub', 'sbb']

const result = computed(() => evaluateAlu(operation.value, inputA.value, inputB.value, carryIn.value))
const meta = computed(() => getAluOperationMeta(operation.value))
const subtracting = computed(() => operation.value === 'sub' || operation.value === 'sbb')
const bitsB = computed(() => decimalToBits(inputB.value, 8))
const transformedBits = computed(() => decimalToBits(result.value.transformedB, 8))
const resultBits = computed(() => decimalToBits(result.value.result, 8))

function chooseExample(a: number, b: number) {
  inputA.value = a
  inputB.value = b
}
</script>

<template>
  <div class="unified-arithmetic" data-testid="unified-arithmetic">
    <div class="arithmetic-controls">
      <div class="operation-buttons"><span>ARITHMETIC MODE</span><button v-for="item in arithmeticOperations" :key="item" type="button" :class="{ active:operation===item }" :data-testid="`arithmetic-${item}`" @click="operation=item"><b>{{ getAluOperationMeta(item).shortName }}</b><strong>{{ getAluOperationMeta(item).name }}</strong><small>{{ getAluOperationMeta(item).codeBits }}</small></button></div>
      <div class="example-buttons"><span>EXAMPLES</span><button v-for="example in [{a:5,b:3},{a:3,b:5},{a:200,b:100},{a:0,b:1}]" :key="`${example.a}-${example.b}`" type="button" :class="{ active:inputA===example.a && inputB===example.b }" @click="chooseExample(example.a,example.b)">{{ example.a }} / {{ example.b }}</button></div>
      <button type="button" class="carry-input" :class="{ on:carryIn===1, relevant:operation==='adc' || operation==='sbb' }" :aria-pressed="carryIn===1" data-testid="arithmetic-carry-in" @click="carryIn=carryIn===1?0:1"><span>{{ operation==='sbb' ? 'BORROW IN' : 'CARRY IN' }}</span><strong>{{ carryIn }}</strong><small>{{ operation==='adc' || operation==='sbb' ? '本操作会使用' : '本操作忽略' }}</small></button>
    </div>

    <div class="transform-story">
      <div class="number-box"><span>INPUT A</span><strong>0x{{ formatHexByte(inputA) }}</strong><b>{{ decimalToBits(inputA,8).join('') }}</b><small>{{ inputA }}<sub>10</sub></small></div><i>→</i>
      <div class="number-box"><span>INPUT B</span><strong>0x{{ formatHexByte(inputB) }}</strong><b>{{ bitsB.join('') }}</b><small>{{ inputB }}<sub>10</sub></small></div><i>→</i>
      <div class="invert-box" :class="{ active:subtracting }"><span>B TRANSFORM</span><strong>{{ subtracting ? 'NOT B' : 'B 原样通过' }}</strong><div><b v-for="(bit,index) in transformedBits" :key="index" :class="{ changed:bit!==bitsB[index] }">{{ bit }}</b></div><small>0x{{ formatHexByte(result.transformedB) }}</small></div><i>→</i>
      <div class="carry-box"><span>ADDER CI</span><strong>{{ result.adderCarryIn }}</strong><small>{{ subtracting ? (operation==='sbb' ? '1 − BORROW IN' : '+1 完成补数') : operation==='adc' ? '来自 CARRY IN' : '固定为 0' }}</small></div><i>→</i>
      <div class="adder-box"><span>SAME 8-BIT ADDER</span><strong>A + B′ + CI</strong><small>加法和减法共用这一组全加器</small></div>
    </div>

    <div class="arithmetic-result">
      <div><span>SELECTED OPERATION</span><strong>{{ meta.shortName }} / {{ meta.expression }}</strong><small>{{ meta.description }}</small></div>
      <div><span>MATHEMATICAL VALUE</span><strong>{{ result.rawResult }}</strong><small>未限制位宽的真实算术结果</small></div>
      <div class="byte-result"><span>8-BIT RESULT</span><strong data-testid="arithmetic-result">0x{{ formatHexByte(result.result) }}</strong><b>{{ resultBits.join('') }}</b><small>{{ result.result }}<sub>10</sub></small></div>
      <div class="flag-result" :class="{ on:result.flags.carry===1 }"><span>{{ subtracting ? 'BORROW OUT' : 'CARRY OUT' }}</span><i /><strong>{{ result.flags.carry }}</strong><small>{{ subtracting ? '1 表示不够减，需要借位' : '1 表示结果超出 8 位' }}</small></div>
    </div>

    <aside><strong>统一的关键</strong><span v-if="subtracting">减去 B 等价于加上 NOT B 再加 1；SBB 需要再减去借位，因此加法器 CI 使用 1 − BORROW IN。</span><span v-else>加法让 B 原样进入；ADC 才把外部 Carry In 接到最低位全加器。</span></aside>
  </div>
</template>

<style scoped>
.unified-arithmetic{border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.arithmetic-controls{display:grid;grid-template-columns:1.5fr 1fr .45fr;gap:8px;padding:14px;border-bottom:1px solid #303c34;background:#080d0a}.operation-buttons,.example-buttons{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.operation-buttons>span,.example-buttons>span,.carry-input span,.transform-story span,.arithmetic-result span{grid-column:1/-1;color:#617067;font:700 7px/1 var(--font-mono);letter-spacing:.08em}.operation-buttons button{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:6px;padding:8px;color:#68766c;border:1px solid #344139;background:#0d130f;text-align:left}.operation-buttons button.active{color:#211708;border-color:#dca64c;background:#ca903a}.operation-buttons b,.operation-buttons small{font:800 7px/1 var(--font-mono)}.operation-buttons strong{font:700 8px/1 var(--font-cn)}.example-buttons button{color:#69766d;border:1px solid #344139;background:#0d130f;font:700 7px/1 var(--font-mono)}.example-buttons button.active{color:#dca64c;border-color:#876537;background:#18150d}.carry-input{display:grid;place-items:center;align-content:center;gap:7px;color:#66736a;border:1px solid #344139;background:#0d130f}.carry-input strong{font:800 20px/1 var(--font-mono)}.carry-input small{font:600 6px/1.3 var(--font-cn)}.carry-input.relevant{border-color:#7a6039}.carry-input.on{color:#dca64c;border-color:#916b38;background:#18150d}.transform-story{display:grid;grid-template-columns:1fr auto 1fr auto 1.2fr auto .7fr auto 1.1fr;align-items:center;gap:7px;padding:14px;overflow-x:auto}.transform-story>i{color:#8f6a38;font-style:normal}.number-box,.invert-box,.carry-box,.adder-box{min-width:115px;min-height:120px;display:grid;place-items:center;align-content:center;gap:8px;color:#68766c;border:3px solid #4d5a51;background:#0e140f;text-align:center}.number-box strong,.invert-box strong,.carry-box strong,.adder-box strong{color:#d0c79f;font:800 11px/1 var(--font-mono)}.number-box b,.number-box small,.invert-box small,.carry-box small,.adder-box small{font:700 6px/1.35 var(--font-mono)}.invert-box>div{display:grid;grid-template-columns:repeat(8,1fr);gap:2px}.invert-box>div b{padding:4px;color:#5f6d63;border:1px solid #344139;font:800 5px/1 var(--font-mono)}.invert-box>div b.changed{color:#211708;border-color:#dba64c;background:#ca903a}.invert-box.active{color:#dca64c;border-color:#8c6837;background:#18150d}.carry-box{min-width:90px}.adder-box{border-color:#78663f}.arithmetic-result{display:grid;grid-template-columns:1.2fr .8fr 1fr .8fr;gap:7px;margin:0 14px;padding:10px;border:1px solid #354239;background:#0d130f}.arithmetic-result>div{display:grid;place-items:center;align-content:center;gap:7px;min-height:85px;padding:8px;border:1px solid #303c34;background:#090e0b;text-align:center}.arithmetic-result strong{color:#c5c4b2;font:800 11px/1.2 var(--font-mono)}.arithmetic-result small{color:#647168;font:600 7px/1.35 var(--font-cn)}.arithmetic-result .byte-result{border-color:#806137;background:#18150d}.byte-result strong{color:#dca64c;font-size:18px}.byte-result b{color:#87a77f;font:800 8px/1 var(--font-mono)}.flag-result i{width:29px;height:29px;border:4px solid #46534a;border-radius:50%;background:#263129}.flag-result.on{color:#df8d76;border-color:#915247;background:#19110f}.flag-result.on i{border-color:#e49a82;background:#ffb08e;box-shadow:0 0 10px rgba(255,159,129,.45)}.unified-arithmetic>aside{display:flex;gap:9px;margin:12px 14px 14px;padding:10px;color:#718078;border-left:3px solid #b17e3a;background:#15130d;font:600 8px/1.5 var(--font-cn)}.unified-arithmetic>aside strong{color:#d6a24a;white-space:nowrap}@media(max-width:1000px){.arithmetic-controls{grid-template-columns:1fr}.carry-input{min-height:70px}.transform-story{grid-template-columns:1fr}.transform-story>i{transform:rotate(90deg);text-align:center}.arithmetic-result{grid-template-columns:repeat(2,1fr)}}@media(max-width:650px){.operation-buttons,.example-buttons,.arithmetic-result{grid-template-columns:1fr}.unified-arithmetic>aside{display:grid}}@media(prefers-reduced-motion:reduce){.flag-result.on i{box-shadow:none}}
</style>
