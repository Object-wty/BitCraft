<script setup lang="ts">
import { computed, ref } from 'vue'

interface CpuPart {
  id: string
  short: string
  title: string
  from: string
  stores: string
  role: string
  controls: string
  kind: 'memory' | 'address' | 'control' | 'compute'
}

const parts: CpuPart[] = [
  { id: 'ram', short: 'RAM', title: '随机访问存储器', from: '第 9 章', stores: '程序字节与结果数据', role: '按照地址读出一个字节，或在写入脉冲到来时保存一个字节。', controls: 'RAM OUT ENABLE · RAM WRITE', kind: 'memory' },
  { id: 'pc', short: 'PC', title: '程序计数器', from: '第 8 / 12 章', stores: '下一字节的 16 位地址', role: '每取出一个程序字节就加一，因此机器知道下一步该读哪里。', controls: 'PC ENABLE · PC CLOCK', kind: 'address' },
  { id: 'ir', short: 'IR', title: '指令锁存器', from: '第 8 章', stores: '当前操作码和操作数', role: '把总线上一闪而过的字节记住，让译码器有稳定输入。', controls: 'IR CLOCK · OPERAND CLOCK', kind: 'control' },
  { id: 'decoder', short: 'DEC', title: '指令译码器', from: '本章', stores: '当前微操作阶段', role: '把操作码翻译成一组控制信号，决定这一拍谁输出、谁保存。', controls: 'CONTROL MATRIX · PHASE COUNTER', kind: 'control' },
  { id: 'registers', short: 'REG', title: '寄存器阵列', from: '第 12 章', stores: 'A、B、C、D、E、H、L', role: '保存正在使用的字节；H/L 还能组合成 16 位地址。', controls: 'RA ENABLE · RA CLOCK · ACC CLOCK', kind: 'memory' },
  { id: 'alu', short: 'ALU', title: '算术逻辑单元', from: '第 11 章', stores: '运算候选与 CY/Z/S 标志', role: '执行加法和带进位加法，本章由操作码决定使用哪一种。', controls: 'ALU CLOCK · ALU ENABLE', kind: 'compute' },
  { id: 'clock', short: 'CLK', title: '系统时钟', from: '第 8 章', stores: '不保存数据', role: '给所有部件统一节奏；每个时钟沿只执行控制器规定的微操作。', controls: 'CLOCK ↑', kind: 'control' },
]

const selectedId = ref('decoder')
const selected = computed(() => parts.find((part) => part.id === selectedId.value)!)
</script>

<template>
  <div class="architecture-lab" data-testid="cpu-architecture">
    <div class="machine-map">
      <div class="bus address-bus"><span>16-BIT ADDRESS BUS</span><i /><strong>访问哪里</strong></div>
      <div class="part-grid">
        <button v-for="part in parts" :key="part.id" type="button" :class="[part.kind,{ selected:selectedId===part.id }]" :aria-pressed="selectedId===part.id" :data-testid="`cpu-part-${part.id}`" @click="selectedId=part.id"><span>{{ part.from }}</span><strong>{{ part.short }}</strong><small>{{ part.title }}</small></button>
      </div>
      <div class="bus data-bus"><span>8-BIT DATA BUS</span><i /><strong>传送什么</strong></div>
      <div class="control-lines"><i v-for="index in 12" :key="index" /><span>CONTROL LINES / 谁输出 · 谁接收 · 何时保存</span></div>
    </div>

    <aside class="part-inspector" aria-live="polite">
      <header><span>SELECTED MODULE</span><strong>{{ selected.short }} / {{ selected.title }}</strong><b>{{ selected.from }}</b></header>
      <div><article><span>保存什么</span><strong>{{ selected.stores }}</strong></article><article><span>在 CPU 中做什么</span><strong>{{ selected.role }}</strong></article></div>
      <footer><span>CONTROL INPUTS</span><strong>{{ selected.controls }}</strong></footer>
    </aside>

    <div class="three-paths"><article><i /><div><span>ADDRESS BUS</span><strong>PC 或 HL 提供 16 位地址</strong></div></article><article><i /><div><span>DATA BUS</span><strong>RAM、ALU 或寄存器提供 8 位字节</strong></div></article><article><i /><div><span>CONTROL</span><strong>译码器安排每一个时钟沿</strong></div></article></div>
  </div>
</template>

<style scoped>
.architecture-lab{display:grid;gap:12px}.machine-map{padding:15px;border:1px solid #39463e;background:#080d0a}.bus{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;color:#65736a;font:800 7px/1 var(--font-mono);letter-spacing:.09em}.bus i{height:5px}.bus strong{font-size:8px}.address-bus i{background:repeating-linear-gradient(90deg,#6f906d 0 10px,transparent 10px 14px)}.address-bus strong{color:#9fbc99}.data-bus{margin-top:12px}.data-bus i{background:repeating-linear-gradient(90deg,#a67839 0 10px,transparent 10px 14px)}.data-bus strong{color:#d5a04a}.part-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin-top:12px}.part-grid button{min-height:105px;display:grid;place-items:center;align-content:center;gap:8px;color:#738078;border:2px solid #3a473e;background:#0e140f}.part-grid button:hover,.part-grid button:focus-visible{border-color:#87683a;outline:none}.part-grid span,.part-grid small{font:700 7px/1.2 var(--font-mono)}.part-grid strong{color:#c9c6b1;font:900 19px/1 var(--font-mono)}.part-grid button.selected{color:#dca74d;border-color:#a17638;background:#18150d;box-shadow:inset 0 4px #d29a42}.part-grid .control{border-style:dashed}.part-grid .address{border-bottom-color:#759072}.part-grid .compute{border-bottom-color:#a36b51}.control-lines{display:grid;grid-template-columns:repeat(12,1fr);gap:6px;margin-top:12px}.control-lines i{height:20px;border-inline:1px solid #586458;background:linear-gradient(90deg,transparent 48%,#66756a 48% 52%,transparent 52%)}.control-lines span{grid-column:1/-1;color:#66746a;font:800 7px/1 var(--font-mono);text-align:center}.part-inspector{border:1px solid #3a473e;background:#0d130e}.part-inspector header{display:grid;grid-template-columns:1fr auto;gap:7px 12px;padding:13px;border-bottom:1px solid #344139}.part-inspector header span,.part-inspector article span,.part-inspector footer span{color:#637168;font:700 7px/1 var(--font-mono);letter-spacing:.1em}.part-inspector header strong{color:#d5ceb5;font:800 12px/1.3 var(--font-cn)}.part-inspector header b{grid-row:1/3;grid-column:2;align-self:center;padding:7px;color:#d7a34c;border:1px solid #715932;font:800 8px/1 var(--font-mono)}.part-inspector>div{display:grid;grid-template-columns:.7fr 1.3fr;gap:8px;padding:12px}.part-inspector article{display:grid;gap:8px;padding:11px;border:1px solid #344139;background:#090e0b}.part-inspector article strong{color:#929e94;font:600 9px/1.55 var(--font-cn)}.part-inspector footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px;border-top:1px solid #344139}.part-inspector footer strong{color:#d2a04a;font:800 8px/1.4 var(--font-mono);text-align:right}.three-paths{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.three-paths article{display:grid;grid-template-columns:7px 1fr;gap:10px;padding:11px;border:1px solid #354239;background:#0b100d}.three-paths i{background:#718e6e}.three-paths article:nth-child(2) i{background:#bd873b}.three-paths article:nth-child(3) i{background:#805f78}.three-paths span{color:#65736a;font:800 7px/1 var(--font-mono)}.three-paths strong{display:block;margin-top:7px;color:#aeb6a7;font:700 9px/1.4 var(--font-cn)}@media(max-width:900px){.part-grid{grid-template-columns:repeat(4,1fr)}}@media(max-width:650px){.part-grid{grid-template-columns:repeat(2,1fr)}.part-inspector>div,.three-paths{grid-template-columns:1fr}.part-inspector footer{align-items:flex-start;flex-direction:column}.part-inspector footer strong{text-align:left}}
</style>
