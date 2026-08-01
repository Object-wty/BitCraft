<script setup lang="ts">
import type { BusBit, BusStatus } from '../../lib/registerBus'

withDefaults(defineProps<{
  bits: readonly BusBit[]
  label: string
  status?: BusStatus | 'address'
  valueLabel?: string
}>(), {
  status: 'valid',
  valueLabel: '',
})
</script>

<template>
  <div class="bus-rail" :class="`status-${status}`" :style="{ '--bus-width': bits.length }">
    <header>
      <span>{{ label }}</span>
      <strong>{{ valueLabel }}</strong>
    </header>
    <div class="rail-line"><i v-for="index in bits.length" :key="index" /></div>
    <div class="rail-bits" role="img" :aria-label="`${label}：${bits.join('')}`">
      <span
        v-for="(bit, index) in bits"
        :key="index"
        :class="{ on: bit === 1, floating: bit === 'Z', conflict: bit === 'X' }"
      ><small>D{{ bits.length - index - 1 }}</small><b>{{ bit }}</b></span>
    </div>
  </div>
</template>

<style scoped>
.bus-rail{--bus-width:8;padding:13px;border:1px solid #3a473e;background:#090e0b}.bus-rail header{display:flex;align-items:center;justify-content:space-between;gap:12px;color:#66746a;font:700 8px/1 var(--font-mono);letter-spacing:.12em}.bus-rail header strong{color:#d6a24b;font-size:10px}.rail-line{display:grid;grid-template-columns:repeat(var(--bus-width),1fr);gap:7px;margin:11px 7px 6px}.rail-line i{height:3px;background:#886633;box-shadow:0 0 5px rgba(218,162,73,.18)}.rail-bits{display:grid;grid-template-columns:repeat(var(--bus-width),minmax(37px,1fr));gap:7px}.rail-bits span{min-height:50px;display:grid;place-items:center;align-content:center;gap:6px;color:#78857c;border:1px solid #3a473e;background:#111712}.rail-bits small{font:700 6px/1 var(--font-mono)}.rail-bits b{font:800 13px/1 var(--font-mono)}.rail-bits span.on{color:#231707;border-color:#c28f3d;background:#d8a149;box-shadow:0 0 10px rgba(216,161,73,.28)}.rail-bits span.floating{color:#728b75;border-style:dashed;background:#101712}.rail-bits span.conflict{color:#f1c0ac;border-color:#a55f4c;background:#361b16}.status-floating .rail-line i{background:#344138;box-shadow:none}.status-contention{border-color:#8f4e40;background:#160d0b}.status-contention .rail-line i{background:repeating-linear-gradient(90deg,#a35443 0 5px,#2b1713 5px 9px);box-shadow:none}.status-address .rail-line i{background:#688b6a}.status-address .rail-bits span.on{border-color:#71966f;background:#71966f}@media(max-width:720px){.bus-rail{overflow-x:auto}.bus-rail header,.rail-line,.rail-bits{min-width:calc(var(--bus-width) * 52px)}}@media(prefers-reduced-motion:reduce){.rail-bits span.on,.rail-line i{box-shadow:none}}
</style>
