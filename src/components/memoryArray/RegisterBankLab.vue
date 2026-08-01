<script setup lang="ts">
import { computed, ref } from 'vue'
import { decimalToBits, toggleBit, bitsToDecimal } from '../../lib/binary'
import { formatHexByte, writeMemory } from '../../lib/memoryArray'

const cells = ref([0, 0, 0, 0])
const selected = ref(0)
const dataValue = ref(0x2a)
const writeCount = ref(0)

const dataBits = computed(() => decimalToBits(dataValue.value, 8))

function toggleDataBit(index: number) {
  dataValue.value = bitsToDecimal(toggleBit(dataBits.value, index))
}

function writeSelected() {
  cells.value = writeMemory(cells.value, selected.value, dataValue.value)
  writeCount.value += 1
}

function reset() {
  cells.value = [0, 0, 0, 0]
  selected.value = 0
  dataValue.value = 0x2a
  writeCount.value = 0
}
</script>

<template>
  <div class="register-bank" data-testid="register-bank">
    <div class="three-signals">
      <article><span>DATA / 数据</span><strong>写入什么？</strong><p>八根线共同送到所有存储格。</p></article>
      <article><span>ADDRESS / 地址</span><strong>写到哪里？</strong><p>选择线只打开一个存储格。</p></article>
      <article><span>WRITE / 写入</span><strong>什么时候写？</strong><p>只有按下写入脉冲才会覆盖旧值。</p></article>
    </div>

    <div class="shared-data">
      <header><span>SHARED DATA IN</span><strong>{{ dataBits.join('') }} = 0x{{ formatHexByte(dataValue) }}</strong></header>
      <div class="mini-bit-row"><button v-for="(bit,index) in dataBits" :key="index" type="button" :class="{ on:bit===1 }" :aria-pressed="bit===1" :data-testid="`bank-data-${index}`" @click="toggleDataBit(index)"><span>{{ bit }}</span><i /></button></div>
      <div class="data-rail"><b>DATA IN × 8</b><i /></div>
    </div>

    <div class="bank-cells">
      <article v-for="(cell,index) in cells" :key="index" :class="{ selected:selected===index }">
        <button type="button" class="cell-select" :aria-pressed="selected===index" :data-testid="`bank-select-${index}`" @click="selected=index"><span>ADDRESS</span><strong>{{ index }}</strong><small>{{ selected===index ? 'SELECT=1' : 'SELECT=0' }}</small></button>
        <div class="select-wire"><i /><span>{{ selected===index ? 'OPEN' : 'CLOSED' }}</span></div>
        <div class="drawer"><header><span>BYTE {{ index }}</span><strong>0x{{ formatHexByte(cell) }}</strong></header><div><i v-for="(bit,bitIndex) in decimalToBits(cell,8)" :key="bitIndex" :class="{ on:bit===1 }"><b>{{ bit }}</b></i></div><small>{{ decimalToBits(cell,8).join('') }}</small></div>
      </article>
    </div>

    <div class="bank-controls">
      <div><span>CURRENT TARGET</span><strong>地址 {{ selected }} / BYTE {{ selected }}</strong><small>另外三个存储格的 SELECT 都是 0</small></div>
      <button type="button" data-testid="bank-write" @click="writeSelected"><span>WRITE PULSE</span><strong>把 0x{{ formatHexByte(dataValue) }} 写入 BYTE {{ selected }}</strong></button>
      <button type="button" class="reset" @click="reset">RESET</button>
      <output aria-live="polite">已执行 {{ writeCount }} 次写入；当前格保存 0x{{ formatHexByte(cells[selected]!) }}</output>
    </div>
  </div>
</template>

<style scoped>
.register-bank{border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.three-signals{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:14px;border-bottom:1px solid #334037;background:#080d0a}.three-signals article{display:grid;gap:7px;padding:12px;color:#6d7a71;border:1px solid #344139;background:#0e140f}.three-signals span,.shared-data header span,.bank-controls span{color:#617067;font:700 8px/1 var(--font-mono);letter-spacing:.1em}.three-signals strong{color:#c5c4b1;font:700 11px/1.2 var(--font-cn)}.three-signals p{font:600 9px/1.5 var(--font-cn)}.three-signals article:nth-child(1){border-bottom-color:#9c7338}.three-signals article:nth-child(2){border-bottom-color:#78966f}.three-signals article:nth-child(3){border-bottom-color:#a06351}.shared-data{padding:14px 14px 0}.shared-data header{display:flex;justify-content:space-between;gap:10px}.shared-data header strong{color:#d7a149;font:800 11px/1 var(--font-mono)}.mini-bit-row{display:grid;grid-template-columns:repeat(8,1fr);gap:6px;margin-top:11px}.mini-bit-row button{min-height:46px;display:grid;place-items:center;gap:4px;color:#657269;border:1px solid #354239;background:#0c110e}.mini-bit-row span{font:800 10px/1 var(--font-mono)}.mini-bit-row i{width:17px;height:7px;background:#3e4b42}.mini-bit-row button.on{color:#e1a94d;border-color:#866437;background:#18150d}.mini-bit-row button.on i{background:#e5ad4f;box-shadow:0 0 7px rgba(229,173,79,.5)}.data-rail{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:9px;padding:12px 0;color:#836338;font:700 7px/1 var(--font-mono)}.data-rail i{height:4px;background:repeating-linear-gradient(90deg,#9a7139 0 8px,transparent 8px 12px)}.bank-cells{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:14px;border-block:1px solid #303c34;background:#080d0a}.bank-cells>article{display:grid;grid-template-columns:auto 1fr;gap:8px;padding:9px;color:#657269;border:1px solid #38453c;background:#0c110e}.bank-cells>article.selected{color:#dca64c;border-color:#906a37;box-shadow:inset 0 3px #d29a42}.cell-select{display:grid;place-items:center;align-content:center;gap:6px;padding:8px;color:inherit;border:1px solid #36433a;background:#0a0f0c}.cell-select span,.cell-select small{font:700 6px/1 var(--font-mono)}.cell-select strong{font:800 16px/1 var(--font-mono)}.select-wire{display:none}.drawer{display:grid;gap:8px;padding:9px;border-left:3px solid #4b584f;background:#101611}.selected .drawer{border-color:#d29a42}.drawer header{display:flex;justify-content:space-between;font:700 7px/1 var(--font-mono)}.drawer header strong{color:#d2a04a}.drawer>div{display:grid;grid-template-columns:repeat(8,1fr);gap:3px}.drawer i{height:29px;display:grid;place-items:center;border:1px solid #3c493f;background:#172019;font-style:normal}.drawer i.on{color:#241809;border-color:#e0aa4e;background:#d59a42}.drawer i b{font:800 6px/1 var(--font-mono)}.drawer>small{color:#758279;font:700 8px/1 var(--font-mono);text-align:right}.bank-controls{display:grid;grid-template-columns:1fr 1.3fr auto;gap:8px;padding:14px}.bank-controls>div{display:grid;gap:6px;padding:11px;border:1px solid #354239;background:#0c110e}.bank-controls>div strong{color:#c8c5b2;font:700 10px/1.2 var(--font-cn)}.bank-controls>div small{color:#647168;font:600 8px/1.4 var(--font-cn)}.bank-controls button{padding:10px;color:#211708;border:1px solid #dca64b;background:#c88f39;text-align:left}.bank-controls button span{display:block;color:#5c3c13}.bank-controls button strong{display:block;margin-top:7px;font:700 10px/1.3 var(--font-cn)}.bank-controls button.reset{color:#a0786e;border-style:dashed;border-color:#704c43;background:transparent;font:700 8px/1 var(--font-mono)}.bank-controls output{grid-column:1/-1;color:#81927f;font:600 9px/1.4 var(--font-cn)}@media(max-width:950px){.bank-cells{grid-template-columns:repeat(2,1fr)}}@media(max-width:720px){.three-signals,.bank-cells,.bank-controls{grid-template-columns:1fr}.mini-bit-row{overflow-x:auto;grid-template-columns:repeat(8,minmax(48px,1fr))}}@media(prefers-reduced-motion:reduce){.mini-bit-row button.on i{box-shadow:none}}
</style>
