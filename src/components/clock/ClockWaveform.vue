<script setup lang="ts">
import type { ClockWaveSample } from '../../lib/clock'

defineProps<{
  samples: ClockWaveSample[]
  showData?: boolean
  showQ?: boolean
}>()
</script>

<template>
  <div class="waveform" role="img" aria-label="时钟、数据与输出的最近状态时间轴">
    <div class="wave-row clock-row">
      <span>CLK</span>
      <div class="sample-track">
        <div v-for="sample in samples" :key="sample.id" :class="{ high: sample.clock === 1, rising: sample.edge === 'rising', falling: sample.edge === 'falling' }">
          <i /><b>{{ sample.clock }}</b><em v-if="sample.edge === 'rising'">↑</em><em v-else-if="sample.edge === 'falling'">↓</em>
        </div>
      </div>
    </div>
    <div v-if="showData" class="wave-row data-row">
      <span>D</span>
      <div class="sample-track">
        <div v-for="sample in samples" :key="sample.id" :class="{ high: sample.data === 1 }"><i /><b>{{ sample.data ?? 0 }}</b></div>
      </div>
    </div>
    <div v-if="showQ" class="wave-row q-row">
      <span>Q</span>
      <div class="sample-track">
        <div v-for="sample in samples" :key="sample.id" :class="{ high: sample.q === 1 }"><i /><b>{{ sample.q ?? 0 }}</b></div>
      </div>
    </div>
    <div class="sample-index" aria-hidden="true"><span /><b v-for="sample in samples" :key="sample.id">{{ sample.id }}</b></div>
  </div>
</template>

<style scoped>
.waveform { min-width: 0; padding: 13px; border: 1px solid #3a483e; background: #080d0a; overflow-x: auto; }
.wave-row { min-width: 620px; display: grid; grid-template-columns: 42px 1fr; align-items: stretch; }
.wave-row>span { display: grid; place-items: center; color: #d3a04a; border-right: 1px solid #3b483f; font: 800 9px/1 var(--font-mono); }
.sample-track { display: grid; grid-template-columns: repeat(12,1fr); min-height: 54px; }
.sample-track>div { position: relative; min-width: 44px; border-right: 1px solid #273129; }
.sample-track i { position: absolute; right: 0; bottom: 11px; left: 0; height: 3px; background: #465249; }
.sample-track>div.high i { bottom: 39px; background: #dda346; box-shadow: 0 0 7px rgba(221,163,70,.45); }
.sample-track>div.high::before,.sample-track>div:not(.high)+div.high::before,.sample-track>div.high+div:not(.high)::before { content: ''; position: absolute; left: 0; top: 12px; bottom: 12px; width: 3px; background: #dda346; }
.sample-track b { position: absolute; right: 4px; bottom: 16px; color: #59675e; font: 700 6px/1 var(--font-mono); }
.sample-track>div.high b { bottom: 19px; color: #d6a04a; }
.sample-track em { position: absolute; z-index: 2; left: 3px; top: 18px; color: #9cb891; font: 900 13px/1 var(--font-mono); font-style: normal; }
.sample-track>div.falling em { color: #8c7068; }
.data-row>span { color: #84a27d; }
.data-row .sample-track>div.high i,.data-row .sample-track>div.high::before { background: #7fa276; box-shadow: 0 0 7px rgba(127,162,118,.4); }
.q-row>span { color: #cbb878; }
.q-row .sample-track>div.high i,.q-row .sample-track>div.high::before { background: #c8b165; }
.sample-index { min-width: 620px; display: grid; grid-template-columns: 42px repeat(12,1fr); color: #465249; font: 700 6px/1 var(--font-mono); text-align: right; }
.sample-index b { padding: 5px 4px 0; }
@media(prefers-reduced-motion:reduce){.sample-track>div.high i{box-shadow:none}}
</style>
