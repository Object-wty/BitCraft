<script setup lang="ts">
import { computed, ref } from 'vue'
import { decimalToBits } from '../../lib/binary'
import { formatHexByte } from '../../lib/memoryArray'
import { resolveTriStateBus } from '../../lib/registerBus'
import BusBitRail from './BusBitRail.vue'

const sourceA = ref(0xaa)
const sourceB = ref(0x0f)
const enableA = ref(false)
const enableB = ref(false)

const bus = computed(() => resolveTriStateBus([
  { source: 'SOURCE A', value: sourceA.value, enabled: enableA.value },
  { source: 'SOURCE B', value: sourceB.value, enabled: enableB.value },
]))

const statusCopy = computed(() => {
  if (bus.value.status === 'floating') return 'FLOATING：两个缓冲器都断开，八根线显示 Z；Z 不是数字 0。'
  if (bus.value.status === 'contention') {
    const details = bus.value.conflictBits.length > 0
      ? `其中 ${bus.value.conflictBits.length} 根线出现 0/1 冲突。`
      : '虽然数值恰好相同，仍然存在多个主动驱动源。'
    return `CONTENTION：两个来源同时说话。${details}机器禁止把它写进寄存器。`
  }
  return `VALID：只有 ${bus.value.activeSources[0]} 驱动总线，当前字节可以被寄存器接收。`
})

const busValueLabel = computed(() => {
  if (bus.value.status === 'floating') return 'ZZZZ ZZZZ / FLOATING'
  if (bus.value.status === 'contention') return `${bus.value.bits.slice(0, 4).join('')} ${bus.value.bits.slice(4).join('')} / BUS = ?`
  return `${bus.value.bits.slice(0, 4).join('')} ${bus.value.bits.slice(4).join('')} / 0x${formatHexByte(bus.value.value!)}`
})

function normalizeSource(target: 'A' | 'B', event: Event) {
  const input = event.target as HTMLInputElement
  const value = Math.min(255, Math.max(0, Math.trunc(Number(input.value) || 0)))
  if (target === 'A') sourceA.value = value
  else sourceB.value = value
  input.value = String(value)
}

function toggleSource(target: 'A' | 'B') {
  if (target === 'A') enableA.value = !enableA.value
  else enableB.value = !enableB.value
}
</script>

<template>
  <div class="tri-state-lab" data-testid="tri-state-lab">
    <div class="wire-comparison">
      <article>
        <header><span>POINT-TO-POINT</span><strong>每对部件单独拉线</strong></header>
        <div class="wire-mess" aria-hidden="true"><b>R1</b><i /><b>R2</b><i /><b>R3</b><i /><b>R4</b></div>
        <p>部件越多，连线组合会迅速膨胀。</p>
      </article>
      <strong class="versus">VS</strong>
      <article class="shared">
        <header><span>SHARED BUS</span><strong>所有部件共享同一组八根线</strong></header>
        <div class="shared-wire" aria-hidden="true"><b>R1</b><b>R2</b><span>DATA BUS × 8</span><b>R3</b><b>R4</b></div>
        <p>总线负责传送；它不会替寄存器保存数据。</p>
      </article>
    </div>

    <div class="source-grid">
      <article v-for="source in ['A', 'B'] as const" :key="source" :class="{ enabled: source === 'A' ? enableA : enableB }">
        <header><span>SOURCE {{ source }}</span><strong>0x{{ formatHexByte(source === 'A' ? sourceA : sourceB) }}</strong></header>
        <label>
          <span>DECIMAL BYTE</span>
          <input
            type="number"
            min="0"
            max="255"
            :value="source === 'A' ? sourceA : sourceB"
            :data-testid="`source-${source.toLowerCase()}-input`"
            @change="normalizeSource(source, $event)"
          >
        </label>
        <div class="source-bits"><i v-for="(bit,index) in decimalToBits(source === 'A' ? sourceA : sourceB,8)" :key="index" :class="{ on:bit===1 }"><b>{{ bit }}</b></i></div>
        <button
          type="button"
          :aria-pressed="source === 'A' ? enableA : enableB"
          :data-testid="`source-${source.toLowerCase()}-enable`"
          @click="toggleSource(source)"
        ><span>OUTPUT ENABLE</span><strong>{{ (source === 'A' ? enableA : enableB) ? '1 · 正在驱动' : '0 · 输出为 Z' }}</strong></button>
      </article>
    </div>

    <div class="buffer-row" aria-hidden="true">
      <div :class="{ active:enableA }"><span>A</span><strong>▷</strong><i /></div>
      <p>三态缓冲器只有 ENABLE=1 时才把来源接到公共线路</p>
      <div :class="{ active:enableB }"><span>B</span><strong>▷</strong><i /></div>
    </div>

    <BusBitRail :bits="bus.bits" label="8-BIT SHARED DATA BUS" :status="bus.status" :value-label="busValueLabel" />

    <div class="state-readout" :class="bus.status" aria-live="polite" data-testid="tri-state-status">
      <span>{{ bus.status.toUpperCase() }}</span>
      <strong>{{ statusCopy }}</strong>
      <em>{{ bus.status === 'valid' ? 'WRITE ALLOWED' : 'WRITE BLOCKED' }}</em>
    </div>

    <div class="state-legend">
      <article><b>0</b><span>主动把线拉到低电平</span></article>
      <article><b>1</b><span>主动把线拉到高电平</span></article>
      <article><b>Z</b><span>与线路断开，不是数字零</span></article>
      <article><b>X</b><span>两个来源在同一根线上冲突</span></article>
    </div>
  </div>
</template>

<style scoped>
.tri-state-lab{display:grid;gap:14px}.wire-comparison{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:13px}.wire-comparison article{min-height:142px;padding:15px;color:#738078;border:1px solid #344139;background:#0c120e}.wire-comparison header,.source-grid header{display:flex;justify-content:space-between;gap:12px}.wire-comparison header span,.source-grid header span,.state-readout span{color:#65736a;font:700 8px/1 var(--font-mono);letter-spacing:.12em}.wire-comparison header strong,.source-grid header strong{color:#c9c5ae;font:700 11px/1.2 var(--font-cn)}.wire-comparison p{margin-top:12px;font:600 9px/1.5 var(--font-cn)}.versus{color:#5d6a61;font:800 10px/1 var(--font-mono)}.wire-mess{height:45px;display:grid;grid-template-columns:auto 1fr auto 1fr auto 1fr auto;align-items:center;gap:4px;margin-top:17px}.wire-mess b,.shared-wire b{display:grid;place-items:center;height:28px;padding:0 8px;color:#9cac9c;border:1px solid #465449;font:800 8px/1 var(--font-mono)}.wire-mess i{height:15px;border-top:1px solid #8b6040;border-bottom:1px solid #6f865f;transform:skewY(var(--wire-angle,6deg))}.wire-mess i:nth-of-type(2){--wire-angle:-8deg}.shared-wire{display:grid;grid-template-columns:auto auto 1fr auto auto;align-items:center;gap:5px;margin-top:17px}.shared-wire span{display:grid;place-items:center;height:34px;color:#dcaa50;border-block:4px double #936c37;font:800 8px/1 var(--font-mono)}.shared{border-color:#4b593e!important}.source-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.source-grid article{display:grid;gap:12px;padding:14px;border:1px solid #3b473e;background:#0b100d}.source-grid article.enabled{border-color:#9b7037;box-shadow:inset 0 3px #c8913e}.source-grid label{display:grid;grid-template-columns:1fr 105px;align-items:center;gap:10px;color:#6b786f;font:700 8px/1 var(--font-mono)}.source-grid input{width:100%;padding:8px;color:#e0bf79;border:1px solid #445148;background:#070b09;font:800 11px/1 var(--font-mono)}.source-bits{display:grid;grid-template-columns:repeat(8,1fr);gap:5px}.source-bits i{height:29px;display:grid;place-items:center;color:#657269;border:1px solid #344138;background:#111712;font-style:normal}.source-bits i.on{color:#241707;border-color:#b47f35;background:#cf9641}.source-bits b{font:800 7px/1 var(--font-mono)}.source-grid button{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px;color:#768278;border:1px solid #3b483f;background:#101510;text-align:left}.source-grid button span{font:700 8px/1 var(--font-mono);letter-spacing:.1em}.source-grid button strong{font:700 10px/1 var(--font-cn)}.enabled button{color:#241708;border-color:#d3a04a;background:#c48e3c}.buffer-row{display:grid;grid-template-columns:90px 1fr 90px;align-items:center;gap:12px;padding:8px 0;color:#5f6c63}.buffer-row>div{display:grid;grid-template-columns:auto auto 1fr;align-items:center;gap:7px;font:800 9px/1 var(--font-mono)}.buffer-row strong{font-size:22px}.buffer-row i{height:2px;background:#344138}.buffer-row .active{color:#e1a84b}.buffer-row .active i{background:#d19842}.buffer-row p{text-align:center;font:600 9px/1.5 var(--font-cn)}.state-readout{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;padding:13px;border:1px solid #3b483f;background:#0d130e}.state-readout strong{font:600 10px/1.6 var(--font-cn)}.state-readout em{padding:6px 8px;color:#8f9b91;border:1px solid #46534a;font:800 8px/1 var(--font-mono);font-style:normal}.state-readout.valid{border-color:#6e865d}.state-readout.valid em{color:#c7dfb9;border-color:#6e865d}.state-readout.contention{color:#e0aa99;border-color:#8d5042;background:#1a0e0c}.state-readout.contention em{color:#f0b09d;border-color:#a65a48}.state-legend{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}.state-legend article{display:grid;grid-template-columns:28px 1fr;align-items:center;gap:8px;padding:9px;color:#6d7a71;border:1px solid #303c34;background:#090d0b}.state-legend b{display:grid;place-items:center;width:28px;height:28px;color:#d7a448;border:1px solid #665233;font:800 11px/1 var(--font-mono)}.state-legend span{font:600 8px/1.45 var(--font-cn)}@media(max-width:760px){.wire-comparison,.source-grid{grid-template-columns:1fr}.versus{text-align:center}.buffer-row{grid-template-columns:60px 1fr 60px}.state-legend{grid-template-columns:repeat(2,1fr)}}
</style>
