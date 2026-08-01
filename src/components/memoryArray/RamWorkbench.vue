<script setup lang="ts">
import { computed, ref } from 'vue'
import { bitsToDecimal, decimalToBits, toggleBit } from '../../lib/binary'
import {
  createMemory,
  formatHexByte,
  readMemory,
  writeMemory,
} from '../../lib/memoryArray'

const demoMemory = [0x2a, 0x55, 0x0f, 0x80, 0x01, 0x10, 0x20, 0x40, 0x7f, 0x81, 0xaa, 0x33, 0xcc, 0xf0, 0xc5, 0xff]

const memory = ref(createMemory())
const address = ref(3)
const inputValue = ref(0x2a)
const expandedAddress = ref<number | null>(null)
const lastAction = ref<'read' | 'write' | 'clear' | 'demo'>('read')
const writeCount = ref(0)
const statusMessage = ref('地址 3 已选中：读取结果为 0x00。')

const addressBits = computed(() => decimalToBits(address.value, 4))
const inputBits = computed(() => decimalToBits(inputValue.value, 8))
const outputValue = computed(() => readMemory(memory.value, address.value))
const outputBits = computed(() => decimalToBits(outputValue.value, 8))

function selectAddress(next: number, expand = false) {
  address.value = next
  expandedAddress.value = expand ? next : null
  lastAction.value = 'read'
  statusMessage.value = `地址 ${next.toString(16).toUpperCase()} 已选中：立即读出 0x${formatHexByte(readMemory(memory.value, next))}，存储内容没有改变。`
}

function toggleAddressBit(index: number) {
  const next = bitsToDecimal(toggleBit(addressBits.value, index))
  selectAddress(next)
}

function toggleInputBit(index: number) {
  inputValue.value = bitsToDecimal(toggleBit(inputBits.value, index))
  statusMessage.value = `DATA IN 已准备为 0x${formatHexByte(inputValue.value)}；尚未按 WRITE，内存没有改变。`
}

function setInput(next: number) {
  inputValue.value = next
  statusMessage.value = `DATA IN 已准备为 0x${formatHexByte(next)}；请选择地址并按 WRITE。`
}

function writeSelected() {
  memory.value = writeMemory(memory.value, address.value, inputValue.value)
  expandedAddress.value = address.value
  lastAction.value = 'write'
  writeCount.value += 1
  statusMessage.value = `WRITE 完成：0x${formatHexByte(inputValue.value)} 已保存到地址 ${address.value.toString(16).toUpperCase()}。`
}

function clearMemory() {
  memory.value = createMemory()
  expandedAddress.value = null
  lastAction.value = 'clear'
  writeCount.value = 0
  statusMessage.value = '全部 16 个字节已经清零。'
}

function loadDemo() {
  memory.value = [...demoMemory]
  expandedAddress.value = null
  lastAction.value = 'demo'
  statusMessage.value = '演示数据已装入；切换地址可以直接读取每个字节。'
}
</script>

<template>
  <div class="ram-workbench" data-testid="ram-workbench">
    <header class="ram-header">
      <div><span>16 × 8 RANDOM-ACCESS MEMORY</span><strong>16 个地址 × 每格 8 位 = 16 字节 = 128 位</strong></div>
      <div><b>{{ writeCount }} WRITES</b><span>READ: IMMEDIATE</span><span>WRITE: PULSE</span></div>
    </header>

    <div class="bus-map">
      <div class="address-console">
        <header><span>ADDRESS BUS × 4</span><strong>选择一个存储格</strong></header>
        <div><button v-for="(bit,index) in addressBits" :key="index" type="button" :class="{ on:bit===1 }" :aria-pressed="bit===1" :data-testid="`ram-address-bit-${index}`" @click="toggleAddressBit(index)"><span>A{{ 3-index }}</span><strong>{{ bit }}</strong></button></div>
        <output><b>{{ addressBits.join('') }}<sub>2</sub></b><strong>{{ address }}<sub>10</sub></strong><strong>0x{{ address.toString(16).toUpperCase() }}</strong></output>
      </div>

      <div class="bus-lines address-lines" :class="{ active:lastAction==='read' }"><span>4-BIT ADDRESS</span><i /></div>

      <div class="data-console">
        <header><span>DATA IN × 8</span><strong>准备要写入的字节</strong></header>
        <div class="ram-data-bits"><button v-for="(bit,index) in inputBits" :key="index" type="button" :class="{ on:bit===1 }" :aria-pressed="bit===1" :data-testid="`ram-data-bit-${index}`" @click="toggleInputBit(index)"><span>D{{ 7-index }}</span><strong>{{ bit }}</strong></button></div>
        <div class="data-presets"><button v-for="value in [0x00,0x2a,0x55,0xaa,0xc5,0xff]" :key="value" type="button" @click="setInput(value)">0x{{ formatHexByte(value) }}</button></div>
      </div>
    </div>

    <div class="write-path" :class="{ active:lastAction==='write' }"><span>DATA IN × 8</span><i /><button type="button" data-testid="ram-write" @click="writeSelected"><small>WRITE PULSE</small><strong>写入地址 {{ address.toString(16).toUpperCase() }}</strong><b>0x{{ formatHexByte(inputValue) }}</b></button><i /><span>ONLY SELECTED CELL</span></div>

    <div class="memory-board">
      <header><span>MEMORY CELLS / 点击任意格可选中并放大</span><strong>被选中的地址同时连接到 DATA OUT</strong></header>
      <div class="memory-grid">
        <button v-for="(cell,index) in memory" :key="index" type="button" :class="{ selected:address===index, expanded:expandedAddress===index }" :aria-pressed="address===index" :data-testid="`memory-cell-${index}`" @click="selectAddress(index,true)">
          <header><span>ADDR {{ index.toString(16).toUpperCase() }}</span><strong>{{ address===index ? 'SELECT=1' : 'SELECT=0' }}</strong></header>
          <div><i v-for="(bit,bitIndex) in decimalToBits(cell,8)" :key="bitIndex" :class="{ on:bit===1 }"><b>{{ bit }}</b></i></div>
          <output>0x{{ formatHexByte(cell) }}</output><small>{{ decimalToBits(cell,8).join('') }}</small>
        </button>
      </div>
    </div>

    <div class="read-path" :class="{ active:lastAction==='read' || lastAction==='write' }"><span>SELECTED CELL {{ address.toString(16).toUpperCase() }}</span><i /><strong>READ IS IMMEDIATE</strong><i /><span>DATA OUT × 8</span></div>

    <div class="ram-output">
      <div class="output-lamps"><span>DATA OUT</span><i v-for="(bit,index) in outputBits" :key="index" :class="{ on:bit===1 }"><b>{{ bit }}</b><small>Q{{ 7-index }}</small></i></div>
      <div class="output-readout"><span>SELECTED BYTE</span><strong data-testid="ram-output-hex">0x{{ formatHexByte(outputValue) }}</strong><b>{{ outputBits.join('') }}<sub>2</sub></b><output>{{ outputValue }}<sub>10</sub></output></div>
      <div class="memory-actions"><button type="button" data-testid="ram-demo" @click="loadDemo">LOAD DEMO</button><button type="button" class="clear" data-testid="ram-clear" @click="clearMemory">CLEAR ALL</button></div>
    </div>

    <aside class="ram-status" aria-live="polite"><strong>{{ lastAction.toUpperCase() }}</strong><span>{{ statusMessage }}</span></aside>

    <div v-if="expandedAddress!==null" class="cell-magnifier" data-testid="cell-magnifier">
      <header><div><span>MAGNIFIED CELL</span><strong>地址 {{ expandedAddress.toString(16).toUpperCase() }} 内部的 8 个存储位</strong></div><button type="button" aria-label="关闭单元放大" @click="expandedAddress=null">CLOSE ×</button></header>
      <div class="cell-rule"><span>SELECT {{ expandedAddress===address ? '= 1' : '= 0' }}</span><b>AND</b><span>WRITE {{ lastAction==='write' && expandedAddress===address ? '= 1 PULSE' : '= 0' }}</span><i>→</i><strong>{{ expandedAddress===address && lastAction==='write' ? '允许 8 位一起更新' : '保持原值' }}</strong></div>
      <div class="storage-bits"><article v-for="(bit,index) in decimalToBits(memory[expandedAddress]!,8)" :key="index" :class="{ on:bit===1 }"><header><span>BIT {{ 7-index }}</span><strong>DFF{{ 7-index }}</strong></header><div><small>STORED Q</small><i /><b>{{ bit }}</b></div></article></div>
      <p>全局 WRITE 会送到所有格，但只有译码器选中的这一格获得写入允许；其他 15 个字节不会被覆盖。</p>
    </div>
  </div>
</template>

<style scoped>
.ram-workbench{border:1px solid #3c4a40;background:#080d0a;box-shadow:5px 5px 0 #050705}.ram-header{min-height:66px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:0 16px;border-bottom:1px solid #344139;background:#101611}.ram-header>div:first-child{display:grid;gap:7px}.ram-header span,.address-console header span,.data-console header span,.memory-board>header span,.output-lamps>span,.output-readout>span{color:#617067;font:700 8px/1 var(--font-mono);letter-spacing:.1em}.ram-header strong{color:#c6c5b2;font:700 11px/1.3 var(--font-cn)}.ram-header>div:last-child{display:flex;gap:7px;align-items:center}.ram-header b{padding:7px;color:#dca64d;border:1px solid #765a34;background:#18150d;font:800 8px/1 var(--font-mono)}.bus-map{display:grid;grid-template-columns:minmax(250px,.7fr) 90px minmax(440px,1.3fr);gap:10px;align-items:center;padding:14px}.address-console,.data-console{border:1px solid #39463d;background:#0d130f}.address-console>header,.data-console>header,.memory-board>header{min-height:42px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 11px;border-bottom:1px solid #303c34}.address-console header strong,.data-console header strong,.memory-board header strong{color:#aeb6a7;font:700 9px/1.3 var(--font-cn)}.address-console>div{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:10px}.address-console button,.ram-data-bits button{min-height:56px;display:grid;place-items:center;gap:6px;color:#66736a;border:1px solid #354239;background:#0a0f0c}.address-console button.on,.ram-data-bits button.on{color:#e0a94d;border-color:#8a6737;background:#19160e}.address-console button span,.ram-data-bits button span{font:700 6px/1 var(--font-mono)}.address-console button strong,.ram-data-bits button strong{font:800 14px/1 var(--font-mono)}.address-console output{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:5px;padding:0 10px 10px}.address-console output>*{display:grid;place-items:center;min-height:32px;color:#d3a149;border:1px solid #38453c;background:#080d0a;font:800 9px/1 var(--font-mono)}.bus-lines{display:grid;gap:6px;color:#657269;text-align:center}.bus-lines span{font:700 6px/1 var(--font-mono)}.bus-lines i{height:5px;background:repeating-linear-gradient(90deg,#4d5b51 0 7px,transparent 7px 11px)}.bus-lines.active{color:#8fa886}.bus-lines.active i{background:repeating-linear-gradient(90deg,#7f9c77 0 7px,transparent 7px 11px)}.ram-data-bits{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;padding:10px}.data-presets{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;padding:0 10px 10px}.data-presets button{min-height:28px;color:#718078;border:1px solid #344139;background:#090e0b;font:800 7px/1 var(--font-mono)}.data-presets button:hover,.data-presets button:focus-visible{color:#211708;border-color:#dda64c;outline:none;background:#ca913c}.write-path,.read-path{display:grid;grid-template-columns:auto 1fr auto 1fr auto;align-items:center;gap:10px;padding:12px 14px;color:#647168;background:#0b100d}.write-path span,.read-path span,.read-path strong{font:700 7px/1 var(--font-mono)}.write-path i,.read-path i{height:4px;background:#3a473e}.write-path.active i{background:#cf943e;box-shadow:0 0 7px rgba(207,148,62,.4)}.write-path button{min-width:190px;display:grid;grid-template-columns:1fr auto;gap:6px;padding:11px;color:#221708;border:1px solid #e0aa4d;background:#ca903a;text-align:left}.write-path button small{grid-column:1/-1;font:800 6px/1 var(--font-mono)}.write-path button strong{font:700 9px/1.3 var(--font-cn)}.write-path button b{font:800 11px/1 var(--font-mono)}.memory-board{margin:0 14px;border:1px solid #354239;background:#090e0b}.memory-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;padding:10px}.memory-grid>button{display:grid;grid-template-columns:1fr auto;gap:7px;padding:9px;color:#657269;border:1px solid #344139;background:#0c110e;text-align:left}.memory-grid>button:hover,.memory-grid>button:focus-visible{border-color:#8d6a39;outline:none}.memory-grid>button>header{grid-column:1/-1;display:flex;justify-content:space-between;font:700 6px/1 var(--font-mono)}.memory-grid>button>header strong{color:#4f5d53}.memory-grid>button>div{grid-column:1/-1;display:grid;grid-template-columns:repeat(8,1fr);gap:3px}.memory-grid i{height:25px;display:grid;place-items:center;border:1px solid #354239;background:#172019;font-style:normal}.memory-grid i.on{color:#25190a;border-color:#dba54c;background:#cb913c}.memory-grid i b{font:800 6px/1 var(--font-mono)}.memory-grid output{color:#d3a149;font:800 14px/1 var(--font-mono)}.memory-grid small{align-self:end;color:#5e6c62;font:700 7px/1 var(--font-mono)}.memory-grid>button.selected{color:#dda64c;border-color:#987039;background:#18150d;box-shadow:inset 3px 0 #d69c43}.memory-grid>button.selected header strong{color:#95b28d}.memory-grid>button.expanded{outline:1px dashed #9cb394;outline-offset:2px}.read-path.active{color:#8aa381}.read-path.active i{background:#799672}.ram-output{display:grid;grid-template-columns:1.5fr .7fr auto;gap:9px;padding:14px}.output-lamps{display:grid;grid-template-columns:auto repeat(8,1fr);align-items:center;gap:5px;padding:10px;border:1px solid #354239;background:#0d130f}.output-lamps>span{writing-mode:vertical-rl}.output-lamps>i{min-height:55px;display:grid;place-items:center;align-content:center;gap:6px;color:#5c6960;border:1px solid #344139;background:#101611;font-style:normal}.output-lamps>i.on{color:#e1aa4c;border-color:#8d6837;background:#19160e}.output-lamps i b{font:800 11px/1 var(--font-mono)}.output-lamps i small{font:700 5px/1 var(--font-mono)}.output-readout{display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px;padding:10px;border:1px solid #354239;background:#0d130f}.output-readout>span{grid-column:1/-1}.output-readout>strong{color:#dba64d;font:800 22px/1 var(--font-mono)}.output-readout>b,.output-readout output{color:#89a681;font:800 8px/1 var(--font-mono)}.memory-actions{display:grid;gap:6px}.memory-actions button{padding:0 12px;color:#83917f;border:1px solid #405047;background:#101611;font:700 7px/1 var(--font-mono)}.memory-actions button.clear{color:#a3786e;border-style:dashed;border-color:#704b43;background:#15100e}.ram-status{display:flex;gap:10px;margin:0 14px 14px;padding:11px;color:#758279;border-left:3px solid #8ba282;background:#101510;font:600 9px/1.5 var(--font-cn)}.ram-status strong{color:#d8a34b;font-family:var(--font-mono)}.cell-magnifier{margin:0 14px 14px;border:1px solid #506254;background:#0d130f}.cell-magnifier>header{display:flex;align-items:center;justify-content:space-between;padding:12px;border-bottom:1px solid #3c493f;background:#121914}.cell-magnifier>header>div{display:grid;gap:6px}.cell-magnifier header span{color:#68766c;font:700 7px/1 var(--font-mono)}.cell-magnifier header strong{color:#c8c7b4;font:700 11px/1.3 var(--font-cn)}.cell-magnifier header button{padding:8px;color:#9c746a;border:1px dashed #714d44;background:transparent;font:700 7px/1 var(--font-mono)}.cell-rule{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:9px;padding:12px;color:#718078;font:700 8px/1 var(--font-mono)}.cell-rule span{padding:7px;border:1px solid #4a584e;background:#0a0f0c}.cell-rule b{color:#d5a047}.cell-rule strong{color:#90aa88}.storage-bits{display:grid;grid-template-columns:repeat(8,1fr);gap:7px;padding:0 12px 12px}.storage-bits article{display:grid;gap:7px;padding:8px;color:#657269;border:1px solid #354239;background:#0a0f0c}.storage-bits article>header{display:grid;gap:4px;text-align:center}.storage-bits article header span{font:700 6px/1 var(--font-mono)}.storage-bits article header strong{color:#bfc1af;font:800 8px/1 var(--font-mono)}.storage-bits article>div{display:grid;place-items:center;gap:5px}.storage-bits article small{font:700 6px/1 var(--font-mono)}.storage-bits article i{width:27px;height:27px;border:4px solid #46534a;border-radius:50%;background:#263129}.storage-bits article b{font:800 13px/1 var(--font-mono)}.storage-bits article.on{color:#e0a94d;border-color:#8a6737;background:#19160e}.storage-bits article.on i{border-color:#e6b055;background:#ffe08a}.cell-magnifier>p{margin:0 12px 12px;padding:10px;color:#718078;border-left:3px solid #789270;background:#101510;font:600 9px/1.5 var(--font-cn)}@media(max-width:1050px){.bus-map{grid-template-columns:1fr}.bus-lines{grid-template-columns:auto 1fr;align-items:center}.memory-grid{grid-template-columns:repeat(2,1fr)}.ram-output{grid-template-columns:1fr}.memory-actions{grid-template-columns:1fr 1fr}.memory-actions button{min-height:40px}}@media(max-width:720px){.ram-header{align-items:flex-start;flex-direction:column;padding:14px}.ram-header>div:last-child{flex-wrap:wrap}.ram-data-bits,.storage-bits{overflow-x:auto;grid-template-columns:repeat(8,minmax(54px,1fr))}.data-presets{grid-template-columns:repeat(3,1fr)}.write-path,.read-path{grid-template-columns:1fr;text-align:center}.write-path i,.read-path i{width:4px;height:18px;justify-self:center}.memory-grid{grid-template-columns:1fr}.output-lamps{overflow-x:auto;grid-template-columns:auto repeat(8,minmax(45px,1fr))}.ram-status{display:grid}}@media(prefers-reduced-motion:reduce){.write-path.active i{box-shadow:none}}
</style>
