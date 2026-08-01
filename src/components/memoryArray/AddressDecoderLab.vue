<script setup lang="ts">
import { computed, ref } from 'vue'
import { decodeAddress } from '../../lib/memoryArray'

const width = ref(4)
const address = ref(10)

const addressBits = computed(() =>
  Array.from({ length: width.value }, (_, index) =>
    (address.value & 2 ** (width.value - index - 1) ? 1 : 0),
  ),
)
const selectionLines = computed(() => decodeAddress(address.value, width.value))
const hexAddress = computed(() => address.value.toString(16).toUpperCase())

function setWidth(next: number) {
  width.value = next
  address.value = Math.min(address.value, 2 ** next - 1)
}

function toggleAddressBit(index: number) {
  address.value ^= 2 ** (width.value - index - 1)
}
</script>

<template>
  <div class="decoder-lab" data-testid="address-decoder">
    <div class="width-telescope">
      <header><span>ADDRESS CAPACITY</span><strong>增加一根地址线，存储格数量翻倍</strong></header>
      <div class="width-buttons"><button v-for="item in [1,2,3,4]" :key="item" type="button" :class="{ active:width===item }" :data-testid="`decoder-width-${item}`" @click="setWidth(item)"><span>{{ item }} ADDRESS BITS</span><strong>{{ 2 ** item }} 个存储格</strong><small>2<sup>{{ item }}</sup> = {{ 2 ** item }}</small></button></div>
      <div class="capacity-equation"><span>当前容量</span><strong>{{ width }} 根地址线 → {{ 2 ** width }} 个唯一地址</strong><p>地址只负责选择位置，不携带要保存的数据。</p></div>
    </div>

    <div class="decoder-machine">
      <header><span>ONE-HOT DECODER</span><strong>一个二进制地址，只打开一条选择线</strong></header>
      <div class="decoder-flow">
        <div class="address-input">
          <span>ADDRESS BUS</span>
          <div><button v-for="(bit,index) in addressBits" :key="index" type="button" :class="{ on:bit===1 }" :aria-pressed="bit===1" :data-testid="`decoder-bit-${index}`" @click="toggleAddressBit(index)"><small>A{{ width-index-1 }}</small><strong>{{ bit }}</strong></button></div>
          <output>{{ addressBits.join('') }}<sub>2</sub> = {{ address }}<sub>10</sub> = {{ hexAddress }}<sub>16</sub></output>
        </div>
        <i aria-hidden="true">→</i>
        <div class="decoder-box"><span>{{ width }}-TO-{{ 2 ** width }}</span><strong>ADDRESS<br />DECODER</strong><small>把组合编号变成单独选择线</small></div>
        <i aria-hidden="true">→</i>
        <div class="selection-panel">
          <span>SELECT LINES</span>
          <div :class="`lines-${width}`"><p v-for="(line,index) in selectionLines" :key="index" :class="{ active:line===1 }" :data-testid="`select-line-${index}`"><i /><b>S{{ index.toString(16).toUpperCase() }}</b><strong>{{ line }}</strong><small v-if="line===1">SELECTED</small></p></div>
        </div>
      </div>
      <aside aria-live="polite"><b>现在只有 S{{ hexAddress }}=1</b><span>因此地址 {{ addressBits.join('') }} 只会打开第 {{ address }} 个存储格，其余 {{ 2 ** width - 1 }} 格继续保持关闭。</span></aside>
    </div>
  </div>
</template>

<style scoped>
.decoder-lab{display:grid;grid-template-columns:minmax(260px,.62fr) minmax(0,1.38fr);gap:14px}.width-telescope,.decoder-machine{min-width:0;border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.width-telescope>header,.decoder-machine>header{min-height:56px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 14px;border-bottom:1px solid #344139;background:#101611}.width-telescope header span,.decoder-machine header span,.address-input>span,.selection-panel>span,.capacity-equation span{color:#617067;font:700 8px/1 var(--font-mono);letter-spacing:.1em}.width-telescope header strong,.decoder-machine header strong{color:#c2c3b1;font:700 10px/1.3 var(--font-cn)}.width-buttons{display:grid;gap:7px;padding:14px}.width-buttons button{display:grid;grid-template-columns:1fr auto;gap:6px;padding:11px;color:#69766d;border:1px solid #36433a;background:#0c110e;text-align:left}.width-buttons button:hover,.width-buttons button:focus-visible{border-color:#906b38;outline:none}.width-buttons span,.width-buttons small{font:700 7px/1 var(--font-mono)}.width-buttons strong{color:#bdc0ae;font:700 10px/1 var(--font-cn)}.width-buttons small{grid-column:1/-1;color:#4f5c53}.width-buttons button.active{color:#dda64c;border-color:#8d6837;background:#18150d;box-shadow:inset 3px 0 #d49a42}.capacity-equation{display:grid;gap:8px;margin:0 14px 14px;padding:12px;color:#718078;border-left:3px solid #7b956f;background:#101510}.capacity-equation strong{color:#d4a049;font:800 12px/1.3 var(--font-mono)}.capacity-equation p{font:600 9px/1.5 var(--font-cn)}.decoder-flow{display:grid;grid-template-columns:minmax(150px,.7fr) auto minmax(130px,.55fr) auto minmax(240px,1fr);align-items:center;gap:9px;padding:14px}.decoder-flow>i{color:#9a723b;font:800 14px/1 var(--font-mono);font-style:normal}.address-input,.selection-panel{display:grid;gap:9px}.address-input>div{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.address-input button{min-height:62px;display:grid;place-items:center;gap:6px;color:#68756c;border:1px solid #37443b;background:#0c110e}.address-input button.on{color:#dfa94e;border-color:#8d6938;background:#19160e}.address-input small{font:700 6px/1 var(--font-mono)}.address-input strong{font:800 14px/1 var(--font-mono)}.address-input output{padding:9px;color:#d3a048;border:1px solid #3b493f;background:#080d0a;font:800 10px/1 var(--font-mono);text-align:center}.decoder-box{min-height:150px;display:grid;place-items:center;align-content:center;gap:10px;color:#77847b;border:4px solid #57635a;background:#111712;text-align:center}.decoder-box span,.decoder-box small{font:700 7px/1.3 var(--font-mono)}.decoder-box strong{color:#d0c8a8;font:800 12px/1.4 var(--font-mono)}.selection-panel>div{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.selection-panel p{min-height:39px;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:4px;padding:5px;color:#526057;border:1px solid #303c34;background:#0b100d;position:relative}.selection-panel p i{width:12px;height:3px;background:#3b473f}.selection-panel p b,.selection-panel p strong{font:800 6px/1 var(--font-mono)}.selection-panel p small{position:absolute;right:2px;bottom:2px;font:700 4px/1 var(--font-mono)}.selection-panel p.active{color:#e0a94d;border-color:#946d37;background:#1a160e}.selection-panel p.active i{background:#e1a84c;box-shadow:0 0 7px rgba(225,168,76,.5)}.decoder-machine aside{display:flex;gap:9px;margin:0 14px 14px;padding:11px;color:#718078;border-left:3px solid #c18a3d;background:#15130d;font:600 9px/1.5 var(--font-cn)}.decoder-machine aside b{color:#dda64c;white-space:nowrap}@media(max-width:1080px){.decoder-lab{grid-template-columns:1fr}.decoder-flow{grid-template-columns:1fr}.decoder-flow>i{transform:rotate(90deg);text-align:center}.decoder-box{min-height:110px}.selection-panel>div{grid-template-columns:repeat(8,1fr)}}@media(max-width:650px){.selection-panel>div{grid-template-columns:repeat(4,1fr)}.decoder-machine aside{display:grid}.address-input>div{grid-template-columns:repeat(4,minmax(54px,1fr));overflow-x:auto}}@media(prefers-reduced-motion:reduce){.selection-panel p.active i{box-shadow:none}}
</style>
