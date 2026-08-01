<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ALU_OPERATIONS,
  decodeAluOperation,
  evaluateAlu,
  getAluOperationMeta,
  type AluFlags,
  type AluOperation,
} from '../../lib/alu'
import { decimalToBits } from '../../lib/binary'
import type { BinaryState } from '../../lib/logicGates'
import { formatHexByte } from '../../lib/memoryArray'

const functionCode = ref(0)
const inputA = ref(0x2a)
const inputB = ref(0x0f)
const carryIn = ref<BinaryState>(0)
const accumulator = ref(0)
const savedFlags = ref<AluFlags>({ carry: 0, zero: 1, sign: 0 })
const history = ref<Array<{ operation: AluOperation; result: number; wrote: boolean; flags: AluFlags }>>([])
const status = ref('组合结果已经计算完成；按 CLOCK 才会保存到 ACC 和 FLAGS。')

const operation = computed(() => decodeAluOperation(functionCode.value))
const meta = computed(() => getAluOperationMeta(operation.value))
const evaluation = computed(() => evaluateAlu(operation.value, inputA.value, inputB.value, carryIn.value))
const selectorBits = computed(() => decimalToBits(functionCode.value, 4).slice(1))
const laneResults = computed(() => ALU_OPERATIONS.map((item) => ({
  meta: item,
  evaluation: evaluateAlu(item.operation, inputA.value, inputB.value, carryIn.value),
})))

function selectOperation(next: AluOperation) {
  functionCode.value = getAluOperationMeta(next).code
  status.value = `${getAluOperationMeta(next).shortName} 已选中；结果仍是实时值，尚未写入 ACC。`
}

function toggleFunctionBit(index: number) {
  functionCode.value ^= 2 ** (2-index)
}

function clockSave() {
  const result = evaluation.value
  if (result.writeResult) {
    accumulator.value = result.result
    status.value = `CLOCK ↑：0x${formatHexByte(result.result)} 已保存到 ACC，三个标志同时更新。`
  } else {
    status.value = `CLOCK ↑：COMPARE 只保存标志，ACC 继续保持 0x${formatHexByte(accumulator.value)}。`
  }
  savedFlags.value = { ...result.flags }
  history.value = [...history.value, {
    operation: operation.value,
    result: result.result,
    wrote: result.writeResult,
    flags: { ...result.flags },
  }].slice(-6)
}

function clear() {
  accumulator.value = 0
  savedFlags.value = { carry: 0, zero: 1, sign: 0 }
  history.value = []
  status.value = 'ACC 与 FLAGS 已清空；输入和功能码保持不变。'
}
</script>

<template>
  <div class="alu-machine" data-testid="alu-machine">
    <header class="alu-header"><div><span>8-BIT ARITHMETIC LOGIC UNIT</span><strong>八条候选运算并行计算，功能码只选中其中一路</strong></div><div><b>F={{ meta.codeBits }}</b><span>{{ meta.shortName }}</span></div></header>

    <div class="alu-input-panel">
      <div class="alu-value"><span>INPUT A</span><strong>0x{{ formatHexByte(inputA) }}</strong><b>{{ decimalToBits(inputA,8).join('') }}</b><div><button v-for="value in [0x00,0x01,0x0f,0x2a,0x55,0xaa,0xc8,0xff]" :key="value" type="button" :class="{ active:inputA===value }" :data-testid="`alu-a-${formatHexByte(value)}`" @click="inputA=value">{{ formatHexByte(value) }}</button></div></div>
      <div class="function-selector"><span>FUNCTION SELECT</span><div class="selector-switches"><button v-for="(bit,index) in selectorBits" :key="index" type="button" :class="{ on:bit===1 }" :aria-pressed="bit===1" :data-testid="`alu-function-bit-${index}`" @click="toggleFunctionBit(index)"><small>F{{ 2-index }}</small><strong>{{ bit }}</strong></button></div><output>{{ meta.codeBits }} → {{ meta.shortName }}</output></div>
      <button type="button" class="carry-input" :class="{ on:carryIn===1, used:operation==='adc' || operation==='sbb' }" :aria-pressed="carryIn===1" data-testid="alu-carry-in" @click="carryIn=carryIn===1?0:1"><span>CY / BORROW IN</span><strong>{{ carryIn }}</strong><small>{{ operation==='adc' || operation==='sbb' ? 'USED BY THIS OPERATION' : 'IGNORED' }}</small></button>
      <div class="alu-value"><span>INPUT B</span><strong>0x{{ formatHexByte(inputB) }}</strong><b>{{ decimalToBits(inputB,8).join('') }}</b><div><button v-for="value in [0x00,0x01,0x0f,0x2a,0x55,0x64,0xaa,0xff]" :key="value" type="button" :class="{ active:inputB===value }" :data-testid="`alu-b-${formatHexByte(value)}`" @click="inputB=value">{{ formatHexByte(value) }}</button></div></div>
    </div>

    <div class="operation-keypad"><button v-for="item in ALU_OPERATIONS" :key="item.operation" type="button" :class="{ active:operation===item.operation }" :data-testid="`alu-operation-${item.operation}`" @click="selectOperation(item.operation)"><span>{{ item.codeBits }}</span><strong>{{ item.shortName }}</strong><small>{{ item.name }}</small></button></div>

    <div class="parallel-lanes"><header><span>PARALLEL FUNCTION LANES</span><strong>所有线路都有答案，但 SELECTOR 只打开一扇门</strong></header><div><article v-for="lane in laneResults" :key="lane.meta.operation" :class="{ selected:operation===lane.meta.operation }"><header><span>{{ lane.meta.codeBits }}</span><strong>{{ lane.meta.shortName }}</strong></header><div class="lane-box"><small>{{ lane.meta.expression }}</small><strong>0x{{ formatHexByte(lane.evaluation.result) }}</strong><b>{{ decimalToBits(lane.evaluation.result,8).join('') }}</b></div><footer>{{ operation===lane.meta.operation ? 'ENABLE=1 / CONNECTED' : 'ENABLE=0 / DISCONNECTED' }}</footer></article></div></div>

    <div class="selector-path"><span>8 CANDIDATE BYTES</span><i /><div><small>8-TO-1 SELECTOR</small><strong>F={{ meta.codeBits }}</strong></div><i /><span>ONE RESULT BYTE</span></div>

    <div class="combinational-output">
      <div><span>SELECTED</span><strong>{{ meta.shortName }}</strong><small>{{ meta.expression }}</small></div>
      <div class="live-result"><span>LIVE RESULT</span><strong data-testid="alu-live-result">0x{{ formatHexByte(evaluation.result) }}</strong><b>{{ decimalToBits(evaluation.result,8).join('') }}</b><small>输入或功能码改变时立即更新</small></div>
      <div class="live-flags"><span>LIVE FLAGS</span><p :class="{ on:evaluation.flags.carry===1 }"><i /><b>CY/B</b><strong>{{ evaluation.flags.carry }}</strong></p><p :class="{ on:evaluation.flags.zero===1 }"><i /><b>Z</b><strong>{{ evaluation.flags.zero }}</strong></p><p :class="{ on:evaluation.flags.sign===1 }"><i /><b>S</b><strong>{{ evaluation.flags.sign }}</strong></p></div>
      <div><span>WRITE POLICY</span><strong>{{ evaluation.writeResult ? 'ACC + FLAGS' : 'FLAGS ONLY' }}</strong><small>{{ evaluation.writeResult ? '普通运算保存结果' : 'COMPARE 保持 ACC' }}</small></div>
    </div>

    <button type="button" class="alu-clock" data-testid="alu-clock" @click="clockSave"><span>CLOCK ↑</span><strong>{{ evaluation.writeResult ? `SAVE 0x${formatHexByte(evaluation.result)} TO ACC` : 'COMPARE: SAVE FLAGS, HOLD ACC' }}</strong><small>实时输出只有在这一瞬间成为机器状态</small></button>

    <div class="saved-state">
      <div class="saved-acc"><span>SAVED ACCUMULATOR</span><strong data-testid="alu-acc">0x{{ formatHexByte(accumulator) }}</strong><b>{{ decimalToBits(accumulator,8).join('') }}</b><small>{{ accumulator }}<sub>10</sub></small></div>
      <div class="saved-flags"><span>SAVED FLAGS</span><p :class="{ on:savedFlags.carry===1 }"><i /><strong>CY / BORROW</strong><b data-testid="alu-flag-carry">{{ savedFlags.carry }}</b><small>进位或借位</small></p><p :class="{ on:savedFlags.zero===1 }"><i /><strong>ZERO</strong><b data-testid="alu-flag-zero">{{ savedFlags.zero }}</b><small>结果是否为 00</small></p><p :class="{ on:savedFlags.sign===1 }"><i /><strong>SIGN</strong><b data-testid="alu-flag-sign">{{ savedFlags.sign }}</b><small>结果最高位 B7</small></p></div>
      <button type="button" @click="clear">CLEAR STATE</button>
    </div>

    <aside class="alu-status" aria-live="polite"><strong>STATE</strong><span>{{ status }}</span></aside>
    <div class="alu-history"><span>RECENT CLOCKS</span><div><p v-for="(item,index) in history" :key="index"><b>{{ getAluOperationMeta(item.operation).shortName }}</b><strong>0x{{ formatHexByte(item.result) }}</strong><small>{{ item.wrote ? 'ACC WRITTEN' : 'ACC HELD' }} / CY{{ item.flags.carry }} Z{{ item.flags.zero }} S{{ item.flags.sign }}</small></p><p v-if="!history.length">还没有保存记录。</p></div></div>
  </div>
</template>

<style scoped>
.alu-machine{border:1px solid #3c4a40;background:#080d0a;box-shadow:5px 5px 0 #050705}.alu-header{min-height:62px;display:flex;align-items:center;justify-content:space-between;gap:15px;padding:0 15px;border-bottom:1px solid #344139;background:#101611}.alu-header>div:first-child{display:grid;gap:7px}.alu-header span,.alu-value>span,.function-selector>span,.carry-input span,.parallel-lanes>header span,.combinational-output span,.saved-state span,.alu-history>span{color:#617067;font:700 7px/1 var(--font-mono);letter-spacing:.08em}.alu-header strong{color:#c6c5b2;font:700 10px/1.2 var(--font-cn)}.alu-header>div:last-child{display:flex;gap:6px}.alu-header b,.alu-header>div:last-child span{padding:7px;color:#d6a249;border:1px solid #765a34;background:#18150d;font:800 8px/1 var(--font-mono)}.alu-input-panel{display:grid;grid-template-columns:1.25fr .7fr .5fr 1.25fr;gap:8px;padding:14px}.alu-value,.function-selector,.carry-input{display:grid;gap:8px;padding:10px;color:#66736a;border:1px solid #354239;background:#0d130f}.alu-value>strong{color:#d9a54c;font:800 17px/1 var(--font-mono)}.alu-value>b{font:800 8px/1 var(--font-mono)}.alu-value>div{display:grid;grid-template-columns:repeat(8,1fr);gap:3px}.alu-value button{min-height:28px;color:#68766c;border:1px solid #344139;background:#090e0b;font:700 6px/1 var(--font-mono)}.alu-value button.active{color:#211708;border-color:#dca64c;background:#ca903a}.selector-switches{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.selector-switches button{min-height:60px;display:grid;place-items:center;gap:6px;color:#66736a;border:1px solid #344139;background:#090e0b}.selector-switches button.on{color:#dca64c;border-color:#8c6837;background:#18150d}.selector-switches small{font:700 6px/1 var(--font-mono)}.selector-switches strong{font:800 14px/1 var(--font-mono)}.function-selector output{padding:8px;color:#d5a149;border:1px solid #354239;background:#090e0b;font:800 9px/1 var(--font-mono);text-align:center}.carry-input{place-items:center;align-content:center;text-align:center}.carry-input strong{font:800 20px/1 var(--font-mono)}.carry-input small{font:600 6px/1.3 var(--font-mono)}.carry-input.used{border-color:#765d37}.carry-input.on{color:#dca64c;border-color:#8c6837;background:#18150d}.operation-keypad{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;padding:0 14px 14px}.operation-keypad button{min-height:57px;display:grid;place-items:center;gap:5px;color:#657269;border:1px solid #344139;background:#0d130f}.operation-keypad button.active{color:#211708;border-color:#dca64c;background:#ca903a;box-shadow:3px 3px 0 #050705}.operation-keypad span,.operation-keypad small{font:700 6px/1 var(--font-mono)}.operation-keypad strong{font:800 10px/1 var(--font-mono)}.parallel-lanes{padding:14px;border-block:1px solid #303c34;background:#090e0b;overflow-x:auto}.parallel-lanes>header{min-width:900px;display:flex;justify-content:space-between;padding-bottom:10px}.parallel-lanes header strong{color:#bfc1af;font:700 9px/1.2 var(--font-cn)}.parallel-lanes>div{min-width:900px;display:grid;grid-template-columns:repeat(8,1fr);gap:7px}.parallel-lanes article{display:grid;gap:6px;padding:8px;color:#5f6d63;border:1px solid #344139;background:#0d130f}.parallel-lanes article>header{display:flex;justify-content:space-between;font:700 6px/1 var(--font-mono)}.lane-box{min-height:78px;display:grid;place-items:center;align-content:center;gap:7px;border:3px solid #4d5a51;background:#101611;text-align:center}.lane-box small,.lane-box b{font:700 6px/1.2 var(--font-mono)}.lane-box strong{color:#c7c6b4;font:800 12px/1 var(--font-mono)}.parallel-lanes footer{font:700 5px/1.2 var(--font-mono);text-align:center}.parallel-lanes article.selected{color:#dca64c;border-color:#8c6837;background:#18150d;box-shadow:inset 0 3px #d49a42}.parallel-lanes article.selected .lane-box{border-color:#9c7338}.selector-path{display:grid;grid-template-columns:auto 1fr auto 1fr auto;align-items:center;gap:8px;padding:12px 14px;color:#718078}.selector-path span,.selector-path small{font:700 6px/1 var(--font-mono)}.selector-path i{height:4px;background:#725b37}.selector-path>div{display:grid;place-items:center;gap:6px;padding:8px;border:3px solid #665c40;background:#15130d}.selector-path strong{color:#dca64c;font:800 9px/1 var(--font-mono)}.combinational-output{display:grid;grid-template-columns:.8fr 1.2fr 1.2fr .9fr;gap:7px;margin:0 14px;padding:10px;border:1px solid #354239;background:#0d130f}.combinational-output>div{display:grid;place-items:center;align-content:center;gap:7px;min-height:92px;padding:8px;border:1px solid #303c34;background:#090e0b;text-align:center}.combinational-output strong{color:#c4c4b2;font:800 10px/1.2 var(--font-mono)}.combinational-output small{color:#647168;font:600 6px/1.3 var(--font-cn)}.live-result{border-color:#806137!important;background:#18150d!important}.live-result>strong{color:#dca64c;font-size:20px}.live-result>b{color:#8ba983;font:800 8px/1 var(--font-mono)}.live-flags{grid-template-columns:repeat(3,1fr)!important}.live-flags>span{grid-column:1/-1}.live-flags p{display:grid;place-items:center;gap:4px}.live-flags p i,.saved-flags p i{width:23px;height:23px;border:4px solid #46534a;border-radius:50%;background:#263129}.live-flags p b,.live-flags p strong{font:800 6px/1 var(--font-mono)}.live-flags p.on{color:#dca64c}.live-flags p.on i,.saved-flags p.on i{border-color:#e5b055;background:#ffe08a}.alu-clock{width:calc(100% - 28px);display:grid;grid-template-columns:auto 1fr;align-items:center;gap:7px 14px;margin:10px 14px;padding:13px;color:#211708;border:1px solid #dfa84c;background:#ca903a;text-align:left}.alu-clock span{grid-row:1/3;font:900 10px/1 var(--font-mono)}.alu-clock strong{font:800 10px/1.2 var(--font-mono)}.alu-clock small{font:700 7px/1.3 var(--font-cn)}.saved-state{display:grid;grid-template-columns:.8fr 1.7fr auto;gap:8px;padding:0 14px 14px}.saved-acc,.saved-flags{display:grid;gap:8px;padding:10px;border:1px solid #354239;background:#0d130f}.saved-acc strong{color:#d9a54c;font:800 20px/1 var(--font-mono)}.saved-acc b,.saved-acc small{color:#809a79;font:800 8px/1 var(--font-mono)}.saved-flags{grid-template-columns:repeat(3,1fr)}.saved-flags>span{grid-column:1/-1}.saved-flags p{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:6px;padding:7px;color:#657269;border:1px solid #303c34;background:#090e0b}.saved-flags p strong,.saved-flags p b,.saved-flags p small{font:700 6px/1.2 var(--font-mono)}.saved-flags p.on{color:#dca64c;border-color:#7f6035;background:#18150d}.saved-state>button{padding:0 12px;color:#9e776d;border:1px dashed #714d44;background:#15100e;font:700 7px/1 var(--font-mono)}.alu-status{display:flex;gap:9px;margin:0 14px 14px;padding:10px;color:#718078;border-left:3px solid #7b966f;background:#101510;font:600 8px/1.5 var(--font-cn)}.alu-status strong{color:#9bb794;font:800 7px/1 var(--font-mono)}.alu-history{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px;padding:11px 14px;border-top:1px solid #303c34;background:#0b100d}.alu-history>div{display:flex;gap:5px;overflow-x:auto}.alu-history p{min-width:125px;display:grid;gap:5px;padding:8px;color:#657269;border:1px solid #344139;background:#0d130f}.alu-history p b,.alu-history p strong,.alu-history p small{font:700 6px/1.2 var(--font-mono)}.alu-history p strong{color:#d5a149}@media(max-width:1100px){.alu-input-panel{grid-template-columns:1fr 1fr}.operation-keypad{grid-template-columns:repeat(4,1fr)}.combinational-output{grid-template-columns:repeat(2,1fr)}}@media(max-width:720px){.alu-input-panel,.combinational-output,.saved-state{grid-template-columns:1fr}.alu-value>div{grid-template-columns:repeat(4,1fr)}.operation-keypad{grid-template-columns:repeat(2,1fr)}.selector-path{grid-template-columns:1fr;text-align:center}.selector-path i{width:4px;height:18px;justify-self:center}.saved-flags{grid-template-columns:1fr}.saved-flags>span{grid-column:1}.saved-state>button{min-height:40px}.alu-status{display:grid}.alu-history{grid-template-columns:1fr}} 
</style>
