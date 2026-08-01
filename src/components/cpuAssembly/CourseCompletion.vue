<script setup lang="ts">
import { chapters } from '../../data/chapters'

defineEmits<{ rerun: []; disassemble: [] }>()

const milestones: Record<string,string> = {
  flashlight:'亮灭成为信号', 'telegraph-relay':'信号跨越距离', 'decimal-binary':'开关表示数字',
  'logic-gates':'电路作出判断', 'binary-adder':'多个位完成加法', 'binary-subtractor':'借位完成减法',
  'feedback-memory':'反馈保存一位', 'clock-flip-flops':'时钟决定写入', 'memory-array':'地址找到字节',
  'automatic-operation':'控制脉冲自动累加', alu:'一个盒子选择运算', 'registers-buses':'寄存器共享线路',
  'cpu-control-signals':'指令展开成微操作', 'build-a-cpu':'所有盒子成为 CPU',
}
</script>

<template>
  <section class="completion" data-testid="course-completion">
    <header><span>ASSEMBLY VERIFIED · 14 / 14</span><h3>你已经从一束光，走到了一台能运行程序的 CPU</h3><p>它不是突然出现的魔法盒子：每一层都能沿着前一层回去解释，每一根总线和控制线也都由你亲手接通。</p></header>
    <div class="signal-chain"><span>亮灭信号</span><i>→</i><span>二进制</span><i>→</i><span>逻辑门</span><i>→</i><span>加减法</span><i>→</i><span>记忆</span><i>→</i><span>时钟</span><i>→</i><span>内存</span><i>→</i><span>ALU</span><i>→</i><span>总线</span><i>→</i><strong>CPU</strong></div>
    <div class="chapter-path"><article v-for="chapter in chapters" :key="chapter.id"><b>✓ {{ chapter.number }}</b><span>{{ chapter.title }}</span><small>{{ milestones[chapter.id] }}</small></article></div>
    <aside><span>FINAL MACHINE OUTPUT</span><strong>1D4C<sub>16</sub> = 7500<sub>10</sub></strong><p>RAM[0010] = 4C · RAM[0011] = 1D · CPU = HALTED</p></aside>
    <div class="completion-actions"><button type="button" data-testid="completion-rerun" @click="$emit('rerun')">重新运行 CPU<small>保留全部 25 条接线</small></button><button type="button" data-testid="completion-disassemble" @click="$emit('disassemble')">拆掉重新组装<small>清空部件和线路</small></button></div>
    <footer>BITCRAFT COMPLETE · FROM LIGHT TO CPU</footer>
  </section>
</template>

<style scoped>
.completion{overflow:hidden;border:1px solid #596e55;background:repeating-linear-gradient(0deg,rgba(140,180,130,.025) 0 1px,transparent 1px 4px),#0b110c;box-shadow:0 0 35px rgba(98,135,91,.12)}.completion>header{display:grid;place-items:center;gap:13px;padding:34px 20px;text-align:center;border-bottom:1px solid #3b4b3b;background:#101810}.completion header>span{color:#9fbe97;font:800 9px/1 var(--font-mono);letter-spacing:.18em}.completion h3{max-width:760px;color:#e6d9b9;font:800 clamp(25px,3vw,40px)/1.15 var(--font-cn);letter-spacing:.04em}.completion header p{max-width:760px;color:#81917f;font:500 11px/1.8 var(--font-cn)}.signal-chain{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:7px;padding:17px;color:#7f8d81;border-bottom:1px solid #354239;background:#0d130e;font:700 8px/1 var(--font-cn)}.signal-chain i{color:#4c5a4e;font-style:normal}.signal-chain strong{padding:7px;color:#142014;background:#8fac87;font:900 9px/1 var(--font-mono)}.chapter-path{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;padding:16px}.chapter-path article{display:grid;gap:7px;min-height:78px;padding:11px;color:#6e7b71;border:1px solid #354239;background:#0c120e}.chapter-path b{color:#8dab87;font:800 7px/1 var(--font-mono)}.chapter-path span{color:#b9bcaa;font:700 9px/1.2 var(--font-cn)}.chapter-path small{font:600 7px/1.3 var(--font-cn)}.completion>aside{display:grid;place-items:center;gap:10px;margin:0 16px 16px;padding:20px;border:1px solid #52684e;background:#101810;text-align:center}.completion aside span{color:#71876e;font:800 7px/1 var(--font-mono);letter-spacing:.15em}.completion aside strong{color:#b9d5b1;font:900 28px/1 var(--font-mono)}.completion aside sub{font-size:.5em}.completion aside p{color:#769071;font:700 8px/1.3 var(--font-mono)}.completion-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 16px 16px}.completion-actions button{min-height:64px;display:grid;align-content:center;gap:7px;padding:11px;color:#c8c6b2;border:1px solid #50634d;background:#111812;text-align:left;font:800 9px/1 var(--font-cn)}.completion-actions button:last-child{color:#9a8279;border-color:#654b43;background:#15100e}.completion-actions small{font:600 7px/1 var(--font-mono)}.completion>footer{padding:19px;color:#a2bd9b;border-top:1px solid #40503f;background:#101710;text-align:center;font:900 11px/1 var(--font-mono);letter-spacing:.17em}@media(max-width:900px){.chapter-path{grid-template-columns:repeat(2,1fr)}}@media(max-width:560px){.chapter-path,.completion-actions{grid-template-columns:1fr}.signal-chain{justify-content:flex-start}}
</style>
