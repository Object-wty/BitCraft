<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CPU_INSTRUCTIONS, decodeInstruction, formatHexByte } from '../../lib/cpu'

interface MatrixRow {
  phase: string
  action: string
  signals: string[]
}

const selectedOpcode = ref<number>(0xc6)
const activeRow = ref(0)
const instruction = computed(() => decodeInstruction(selectedOpcode.value))
const binary = computed(() => selectedOpcode.value.toString(2).padStart(8, '0'))

const signalColumns = [
  ['PC_EN', 'PC ENABLE'],
  ['RAM_OUT', 'RAM OUT'],
  ['IR_CLK', 'IR CLOCK'],
  ['OP_CLK', 'OPERAND CLOCK'],
  ['INC_EN', 'INCREMENT ENABLE'],
  ['PC_CLK', 'PC CLOCK'],
  ['RA_CLK', 'REGISTER CLOCK'],
  ['ALU_CLK', 'ALU CLOCK'],
  ['ALU_EN', 'ALU ENABLE'],
  ['ACC_CLK', 'ACC CLOCK'],
  ['ACC_EN', 'ACC ENABLE'],
  ['HL_EN', 'HL ENABLE'],
  ['RAM_WR', 'RAM WRITE'],
  ['HALT', 'HALT'],
] as const

const rows = computed<MatrixRow[]>(() => {
  const common: MatrixRow[] = [
    { phase: 'FETCH 1', action: '取操作码', signals: ['PC_EN', 'RAM_OUT', 'IR_CLK'] },
    { phase: 'PC + 1', action: '前进到下一字节', signals: ['INC_EN', 'PC_CLK'] },
  ]
  if (!instruction.value) return [{ phase: 'FAULT', action: '未知操作码，安全停机', signals: ['HALT'] }]
  switch (instruction.value.opcode) {
    case 0x3e:
      return [...common,
        { phase: 'FETCH 2', action: '取立即数 d8', signals: ['PC_EN', 'RAM_OUT', 'OP_CLK'] },
        { phase: 'PC + 1', action: '前进到下一条指令', signals: ['INC_EN', 'PC_CLK'] },
        { phase: 'EXECUTE', action: 'd8 写入累加器', signals: ['ACC_CLK'] },
      ]
    case 0xc6:
    case 0xce:
      return [...common,
        { phase: 'FETCH 2', action: '取立即数 d8', signals: ['PC_EN', 'RAM_OUT', 'OP_CLK'] },
        { phase: 'PC + 1', action: '前进到下一条指令', signals: ['INC_EN', 'PC_CLK'] },
        { phase: 'EXECUTE 1', action: `${instruction.value.shortName} 进入 ALU`, signals: ['ALU_CLK'] },
        { phase: 'EXECUTE 2', action: 'ALU 结果写回 A', signals: ['ALU_EN', 'ACC_CLK'] },
      ]
    case 0x32:
      return [...common,
        { phase: 'FETCH 2', action: '取地址低字节到 L', signals: ['PC_EN', 'RAM_OUT', 'OP_CLK', 'RA_CLK'] },
        { phase: 'PC + 1', action: '前进到地址高字节', signals: ['INC_EN', 'PC_CLK'] },
        { phase: 'FETCH 3', action: '取地址高字节到 H', signals: ['PC_EN', 'RAM_OUT', 'OP_CLK', 'RA_CLK'] },
        { phase: 'PC + 1', action: '前进到下一条指令', signals: ['INC_EN', 'PC_CLK'] },
        { phase: 'EXECUTE', action: 'A 写入 RAM[HL]', signals: ['ACC_EN', 'HL_EN', 'RAM_WR'] },
      ]
    default:
      return [...common, { phase: 'EXECUTE', action: '停止控制脉冲', signals: ['HALT'] }]
  }
})

const active = computed(() => rows.value[Math.min(activeRow.value, rows.value.length - 1)]!)

watch(selectedOpcode, () => { activeRow.value = 0 })
</script>

<template>
  <div class="decoder-lab" data-testid="instruction-decoder-lab">
    <div class="opcode-selector">
      <article><span>OPCODE BYTE</span><strong>0x{{ formatHexByte(selectedOpcode) }}</strong><div><i v-for="(bit,index) in binary" :key="index" :class="{ on:bit==='1' }">{{ bit }}</i></div></article>
      <i class="decode-arrow">→</i>
      <article class="decoded" :class="{ unknown:!instruction }"><span>INSTRUCTION DECODER</span><strong data-testid="decoded-mnemonic">{{ instruction?.mnemonic ?? 'UNKNOWN OPCODE' }}</strong><p>{{ instruction?.description ?? '没有对应的控制序列，HALT=1，机器安全停机。' }}</p><b>{{ instruction ? `${instruction.bytes} BYTE${instruction.bytes>1?'S':''}` : 'FAULT' }}</b></article>
    </div>

    <div class="instruction-list"><button v-for="item in CPU_INSTRUCTIONS" :key="item.opcode" type="button" :class="{ active:selectedOpcode===item.opcode }" :data-testid="`opcode-${formatHexByte(item.opcode)}`" @click="selectedOpcode=item.opcode"><span>{{ formatHexByte(item.opcode) }}</span><strong>{{ item.mnemonic }}</strong><small>{{ item.bytes }} BYTE</small></button><button type="button" :class="{ active:selectedOpcode===0xff }" data-testid="opcode-FF" @click="selectedOpcode=0xff"><span>FF</span><strong>UNKNOWN</strong><small>FAULT</small></button></div>

    <div class="matrix-wrap">
      <header><div><span>CONTROL MATRIX</span><strong>操作码决定要走哪些行，每一行只点亮这一拍需要的控制线</strong></div><b>{{ active.phase }} · {{ active.action }}</b></header>
      <div class="control-matrix">
        <div class="matrix-head"><span>MICRO-OP</span><small v-for="column in signalColumns" :key="column[0]" :title="column[1]">{{ column[0] }}</small></div>
        <button v-for="(row,index) in rows" :key="`${row.phase}-${index}`" type="button" :class="{ active:activeRow===index }" @click="activeRow=index"><span><b>{{ row.phase }}</b><small>{{ row.action }}</small></span><i v-for="column in signalColumns" :key="column[0]" :class="{ on:row.signals.includes(column[0]) }">{{ row.signals.includes(column[0]) ? 1 : 0 }}</i></button>
      </div>
    </div>

    <aside class="matrix-explainer" aria-live="polite"><span>ACTIVE CONTROL WORD</span><strong>{{ active.signals.join(' + ') }}</strong><p>{{ active.action }}。没有列出的控制线全部保持 0，因此不会有其他部件误写数据。</p></aside>
  </div>
</template>

<style scoped>
.decoder-lab{display:grid;gap:12px}.opcode-selector{display:grid;grid-template-columns:1fr auto 1.4fr;align-items:center;gap:12px}.opcode-selector article{min-height:145px;display:grid;place-items:center;align-content:center;gap:11px;padding:14px;color:#6c7970;border:1px solid #39463e;background:#0c120e;text-align:center}.opcode-selector span,.matrix-wrap header span,.matrix-explainer span{color:#627067;font:800 7px/1 var(--font-mono);letter-spacing:.11em}.opcode-selector article>strong{color:#dba54c;font:900 27px/1 var(--font-mono)}.opcode-selector article>div{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.opcode-selector article i{width:28px;height:34px;display:grid;place-items:center;color:#69766d;border:1px solid #354239;background:#101611;font:800 8px/1 var(--font-mono);font-style:normal}.opcode-selector article i.on{color:#211708;border-color:#b98137;background:#cf9640}.decode-arrow{color:#d7a34b;font:900 16px/1 var(--font-mono);font-style:normal}.opcode-selector .decoded{position:relative;border-color:#637a5e}.opcode-selector .decoded strong{color:#b9cfb2;font-size:20px}.opcode-selector .decoded p{color:#768379;font:600 9px/1.5 var(--font-cn)}.opcode-selector .decoded b{position:absolute;top:9px;right:9px;padding:6px;color:#d3a04a;border:1px solid #665231;font:800 7px/1 var(--font-mono)}.opcode-selector .decoded.unknown{border-color:#8d5042;background:#180e0c}.opcode-selector .decoded.unknown strong{color:#e0a08e}.instruction-list{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}.instruction-list button{min-height:65px;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:5px 9px;padding:9px;color:#707e74;border:1px solid #37443b;background:#0d130e;text-align:left}.instruction-list span{grid-row:1/3;display:grid;place-items:center;width:30px;height:35px;color:#d09d47;border:1px solid #665132;font:900 10px/1 var(--font-mono)}.instruction-list strong{font:800 9px/1.2 var(--font-mono)}.instruction-list small{font:700 6px/1 var(--font-mono)}.instruction-list button.active{color:#211708;border-color:#d29d46;background:#c88f3c}.instruction-list button.active span{color:#211708;border-color:#70501e}.matrix-wrap{border:1px solid #39463e;background:#080d0a}.matrix-wrap>header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border-bottom:1px solid #344139}.matrix-wrap header>div{display:grid;gap:6px}.matrix-wrap header strong{color:#aeb6a7;font:700 9px/1.3 var(--font-cn)}.matrix-wrap header>b{color:#d5a149;font:800 8px/1 var(--font-mono)}.control-matrix{overflow-x:auto}.matrix-head,.control-matrix>button{min-width:1060px;display:grid;grid-template-columns:170px repeat(14,1fr);align-items:stretch}.matrix-head>*{padding:9px 3px;color:#5f6c63;border-right:1px solid #2f3a32;font:800 6px/1 var(--font-mono);text-align:center}.control-matrix>button{width:100%;padding:0;color:#65736a;border:0;border-bottom:1px solid #2f3a32;background:#0b100d;text-align:initial}.control-matrix>button:hover,.control-matrix>button:focus-visible{outline:1px solid #765c34;outline-offset:-1px}.control-matrix>button>span{display:grid;gap:5px;padding:9px;border-right:1px solid #2f3a32}.control-matrix>button>span b{font:800 7px/1 var(--font-mono)}.control-matrix>button>span small{font:600 7px/1.3 var(--font-cn)}.control-matrix>button>i{display:grid;place-items:center;border-right:1px solid #2f3a32;font:800 7px/1 var(--font-mono);font-style:normal}.control-matrix>button>i.on{color:#211708;background:#cf9742}.control-matrix>button.active{color:#d8a54d;background:#17140d;box-shadow:inset 4px 0 #d29a42}.matrix-explainer{display:grid;grid-template-columns:auto 1fr;gap:8px 12px;padding:12px;color:#748178;border-left:3px solid #718d6d;background:#101510}.matrix-explainer strong{color:#d7a44d;font:800 9px/1.4 var(--font-mono)}.matrix-explainer p{grid-column:1/-1;font:600 9px/1.5 var(--font-cn)}@media(max-width:780px){.opcode-selector{grid-template-columns:1fr}.decode-arrow{transform:rotate(90deg);text-align:center}.instruction-list{grid-template-columns:repeat(2,1fr)}.matrix-wrap>header{align-items:flex-start;flex-direction:column}.matrix-explainer{grid-template-columns:1fr}}
</style>
