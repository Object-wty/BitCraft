<script setup lang="ts">
import { computed, ref } from 'vue'
import { bitsToDecimal, decimalToBits, toggleBit } from '../../lib/binary'
import { formatHexByte, parseHexByte } from '../../lib/memoryArray'

const value = ref(172)
const hexText = ref('AC')
const inputNotice = ref('')

const bits = computed(() => decimalToBits(value.value, 8))
const highNibble = computed(() => bitsToDecimal(bits.value.slice(0, 4)))
const lowNibble = computed(() => bitsToDecimal(bits.value.slice(4)))
const nibbleRows = Array.from({ length: 16 }, (_, number) => ({
  number,
  binary: number.toString(2).padStart(4, '0'),
  hex: number.toString(16).toUpperCase(),
}))

function commitValue(next: number) {
  value.value = next
  hexText.value = formatHexByte(next)
  inputNotice.value = ''
}

function updateDecimal(raw: string) {
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 255) {
    inputNotice.value = '十进制字节必须是 0 到 255 之间的整数。'
    return
  }
  commitValue(parsed)
}

function updateHex(raw: string) {
  hexText.value = raw.toUpperCase()
  const parsed = parseHexByte(raw)
  if (parsed.value === null) {
    inputNotice.value = parsed.error ?? '十六进制输入无效。'
    return
  }
  value.value = parsed.value
  inputNotice.value = ''
}

function normalizeHex() {
  hexText.value = formatHexByte(value.value)
}

function toggleByteBit(index: number) {
  commitValue(bitsToDecimal(toggleBit(bits.value, index)))
}
</script>

<template>
  <div class="byte-hex-lab" data-testid="byte-hex-lab">
    <div class="byte-console">
      <header><span>ONE BYTE</span><strong>8 个灯位，分成两个 4 位小组</strong></header>
      <div class="nibble-labels"><span>HIGH NIBBLE / 高半字节</span><span>LOW NIBBLE / 低半字节</span></div>
      <div class="byte-bits">
        <button v-for="(bit,index) in bits" :key="index" type="button" :class="{ on: bit===1, split: index===4 }" :aria-pressed="bit===1" :aria-label="`位 ${7-index}，当前为 ${bit}`" :data-testid="`byte-bit-${index}`" @click="toggleByteBit(index)">
          <span>B{{ 7-index }}</span><i /><strong>{{ bit }}</strong><small>{{ 2 ** (7-index) }}</small>
        </button>
      </div>
      <div class="format-equation" aria-live="polite">
        <div><span>BINARY</span><strong>{{ bits.slice(0,4).join('') }} {{ bits.slice(4).join('') }}<sub>2</sub></strong></div>
        <b>=</b><div><span>HEXADECIMAL</span><strong data-testid="byte-hex-output">{{ formatHexByte(value) }}<sub>16</sub></strong></div>
        <b>=</b><div><span>DECIMAL</span><strong data-testid="byte-decimal-output">{{ value }}<sub>10</sub></strong></div>
      </div>
      <div class="byte-inputs">
        <label><span>DECIMAL / 十进制</span><input :value="value" type="number" min="0" max="255" inputmode="numeric" data-testid="byte-decimal-input" @input="updateDecimal(($event.target as HTMLInputElement).value)" /></label>
        <label><span>HEX / 十六进制</span><div><b>0x</b><input v-model="hexText" maxlength="4" data-testid="byte-hex-input" @input="updateHex(hexText)" @blur="normalizeHex" /></div></label>
        <div class="byte-presets"><span>PRESETS</span><button v-for="hex in ['00','0F','2A','55','AA','FF']" :key="hex" type="button" @click="commitValue(parseHexByte(hex).value!)">{{ hex }}</button></div>
      </div>
      <p v-if="inputNotice" class="input-notice" role="status">{{ inputNotice }}</p>
    </div>

    <div class="hex-reference">
      <header><span>4 BITS = 1 HEX DIGIT</span><strong>每四位只换一个更短的标签</strong></header>
      <div class="hex-grid">
        <div v-for="row in nibbleRows" :key="row.number" :class="{ high: row.number===highNibble, low: row.number===lowNibble }">
          <span>{{ row.binary }}</span><strong>{{ row.hex }}</strong><small v-if="row.number===highNibble || row.number===lowNibble">{{ row.number===highNibble ? 'HIGH' : 'LOW' }}</small>
        </div>
      </div>
      <aside><strong>十六进制不是新的电路状态</strong><p>机器里仍然只有 0 和 1。我们只是把高四位写成 <b>{{ highNibble.toString(16).toUpperCase() }}</b>，低四位写成 <b>{{ lowNibble.toString(16).toUpperCase() }}</b>，合起来就是 <b>{{ formatHexByte(value) }}</b>。</p></aside>
    </div>
  </div>
</template>

<style scoped>
.byte-hex-lab{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(300px,.75fr);gap:14px}.byte-console,.hex-reference{min-width:0;border:1px solid #3c4a40;background:#090e0b;box-shadow:4px 4px 0 #050705}.byte-console>header,.hex-reference>header{min-height:56px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 14px;border-bottom:1px solid #344139;background:#101611}.byte-console header span,.hex-reference header span,.nibble-labels,.format-equation span,.byte-inputs label>span,.byte-presets>span{color:#627067;font:700 8px/1 var(--font-mono);letter-spacing:.1em}.byte-console header strong,.hex-reference header strong{color:#c3c4b2;font:700 10px/1.3 var(--font-cn)}.nibble-labels{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:13px 14px 0;text-align:center}.nibble-labels span:first-child{color:#d19c44}.nibble-labels span:last-child{color:#86a37f}.byte-bits{display:grid;grid-template-columns:repeat(8,1fr);gap:7px;padding:10px 14px 14px}.byte-bits button{min-width:0;min-height:112px;display:grid;place-items:center;align-content:center;gap:7px;color:#657269;border:1px solid #37443b;background:#0c110e}.byte-bits button.split{margin-left:7px}.byte-bits button:hover,.byte-bits button:focus-visible{border-color:#9b7338;outline:none}.byte-bits span,.byte-bits small{font:700 7px/1 var(--font-mono)}.byte-bits i{width:28px;height:28px;border:4px solid #46534a;border-radius:50%;background:#252f28}.byte-bits strong{font:800 17px/1 var(--font-mono)}.byte-bits button.on{color:#e0a94c;border-color:#876537;background:#19160e}.byte-bits button.on i{border-color:#e7b255;background:#ffe08a;box-shadow:0 0 13px rgba(255,216,119,.55)}.format-equation{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:center;gap:9px;margin:0 14px;padding:13px;border:1px solid #3b493f;background:#080d0a}.format-equation>div{display:grid;place-items:center;gap:8px;text-align:center}.format-equation strong{color:#d9a64d;font:800 16px/1 var(--font-mono)}.format-equation>b{color:#59675e}.byte-inputs{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:8px;padding:14px}.byte-inputs label,.byte-presets{display:grid;gap:7px}.byte-inputs input{width:100%;height:42px;padding:0 10px;color:#e0ba69;border:1px solid #435148;outline:none;background:#0c120e;font:800 16px/1 var(--font-mono)}.byte-inputs label>div{display:grid;grid-template-columns:auto 1fr;align-items:center;color:#6f7c72;border:1px solid #435148;background:#0c120e}.byte-inputs label>div b{padding-left:10px;font:700 10px/1 var(--font-mono)}.byte-inputs label>div input{border:0}.byte-presets{grid-template-columns:repeat(6,1fr);align-content:end}.byte-presets>span{grid-column:1/-1}.byte-presets button{height:42px;color:#728076;border:1px solid #3a473e;background:#0c120e;font:800 8px/1 var(--font-mono)}.byte-presets button:hover,.byte-presets button:focus-visible{color:#1d1609;border-color:#d8a248;outline:none;background:#c68e3a}.input-notice{margin:0 14px 14px;padding:9px;color:#d38a76;border-left:3px solid #9b5849;background:#1a100e;font:600 9px/1.45 var(--font-cn)}.hex-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:14px}.hex-grid>div{min-height:55px;display:grid;place-items:center;align-content:center;gap:5px;color:#647168;border:1px solid #344139;background:#0c110e;position:relative}.hex-grid span{font:700 7px/1 var(--font-mono)}.hex-grid strong{color:#b9bfad;font:800 15px/1 var(--font-mono)}.hex-grid small{position:absolute;top:3px;right:3px;color:#201608;background:#d6a147;font:800 5px/1 var(--font-mono)}.hex-grid>div.high{border-color:#b27e34;box-shadow:inset 0 -3px #cc913b}.hex-grid>div.low{border-color:#6f9368;box-shadow:inset 0 -3px #71956a}.hex-grid>div.high.low{background:linear-gradient(135deg,#1a160e 50%,#101910 50%)}.hex-reference aside{margin:0 14px 14px;padding:13px;color:#718078;border-left:3px solid #789370;background:#101510}.hex-reference aside strong{color:#bfc5b2;font:700 10px/1.3 var(--font-cn)}.hex-reference aside p{margin-top:7px;font:600 9px/1.55 var(--font-cn)}.hex-reference aside b{color:#dca64c;font-family:var(--font-mono)}@media(max-width:1050px){.byte-hex-lab{grid-template-columns:1fr}}@media(max-width:720px){.byte-bits{overflow-x:auto;grid-template-columns:repeat(8,minmax(70px,1fr))}.format-equation,.byte-inputs{grid-template-columns:1fr}.format-equation>b{transform:rotate(90deg);text-align:center}.byte-presets{grid-template-columns:repeat(3,1fr)}}@media(prefers-reduced-motion:reduce){.byte-bits button.on i{box-shadow:none}}
</style>
