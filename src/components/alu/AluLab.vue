<script setup lang="ts">
import AluChallenge from './AluChallenge.vue'
import AluMachine from './AluMachine.vue'
import ByteLogicLab from './ByteLogicLab.vue'
import UnifiedArithmeticLab from './UnifiedArithmeticLab.vue'
</script>

<template>
  <section class="alu-lab" aria-labelledby="alu-lab-title">
    <header class="lab-bar"><div class="lab-title"><span class="lab-led" aria-hidden="true" /><h2 id="alu-lab-title">ARITHMETIC_LOGIC_UNIT / 8 位 ALU 实验台</h2></div><div class="lab-status"><span>INPUT</span><strong>A + B</strong><span>FUNCTION</span><strong>3 BIT</strong><span>FLAGS</span><strong>CY Z S</strong></div></header>

    <section class="section-block logic-section" aria-labelledby="byte-logic-title"><header class="section-heading"><div><span>EXPERIMENT 01</span><h3 id="byte-logic-title">从一个逻辑门扩展到整个字节</h3></div><p>把 AND、XOR、OR 各复制八份，每一列同时处理 A 和 B 的同一位，得到真正的按位逻辑运算。</p></header><ByteLogicLab /></section>

    <section class="section-block arithmetic-section" aria-labelledby="unified-arithmetic-title"><header class="section-heading"><div><span>EXPERIMENT 02</span><h3 id="unified-arithmetic-title">同一个加法器也能完成减法</h3></div><p>对 B 逐位取反并给最低位加入 1，`A + ¬B + 1` 就等于 `A − B`；带借位减法只需调整最低位进位。</p></header><UnifiedArithmeticLab /></section>

    <section class="section-block machine-section" aria-labelledby="alu-machine-title"><header class="section-heading"><div><span>EXPERIMENT 03</span><h3 id="alu-machine-title">完整 ALU：八条路只允许一条到达出口</h3></div><p>三位功能码选择 ADD、ADC、SUB、SBB、AND、XOR、OR 或 CMP；CLOCK 再把结果与三个标志保存为状态。</p></header><AluMachine /></section>

    <section class="section-block challenge-section" aria-labelledby="alu-challenge-title"><header class="section-heading"><div><span>EXPERIMENT 04</span><h3 id="alu-challenge-title">功能验收：溢出、掩码、翻转、借位与比较</h3></div><p>依次完成五个固定任务，最后验证 COMPARE 会更新 Zero 标志，却不会覆盖已经保存的 ACC。</p></header><AluChallenge /></section>

    <footer class="chapter-bridge"><span class="bridge-icon" aria-hidden="true">⇄</span><div><strong>ALU 已经能计算，但数据还需要在部件之间移动</strong><p>下一章将建立寄存器阵列和 8 位数据总线，用选择信号决定哪个寄存器把字节送上总线、哪个寄存器在时钟沿接收。</p></div><span class="next-chapter">NEXT // REGISTERS &amp; BUSSES</span></footer>
  </section>
</template>

<style scoped>
.alu-lab{overflow:hidden;color:#aeb9ae;border:2px solid #3b493f;background:#090d0f;box-shadow:8px 8px 0 #050607}.lab-bar{min-height:54px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 18px;border-bottom:1px solid #37463c;background:#101511}.lab-title,.lab-status{display:flex;align-items:center}.lab-title{gap:10px}.lab-led{width:9px;height:9px;border:1px solid #85a07f;background:#78a26f;box-shadow:0 0 10px rgba(120,162,111,.55)}.lab-title h2,.lab-status{font:700 10px/1 var(--font-mono);letter-spacing:.12em}.lab-title h2{color:#bdc8bc}.lab-status{gap:7px;color:#5d6c62}.lab-status strong{padding:5px 7px;color:#d8a54e;border:1px solid #67512f;background:#17140d}.section-block{padding:30px 24px;border-bottom:1px solid #354238}.logic-section,.machine-section{background:#090d0b}.arithmetic-section,.challenge-section{background:#0a0f0c}.section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:22px}.section-heading div>span{color:#657368;font:700 9px/1 var(--font-mono);letter-spacing:.14em}.section-heading h3{margin-top:8px;color:#d7d0b9;font:700 19px/1.2 var(--font-cn);letter-spacing:.05em}.section-heading p{max-width:510px;color:#6c786e;font:400 11px/1.65 var(--font-cn);text-align:right}.chapter-bridge{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:15px;padding:23px 24px;color:#758178;background:#10130f}.bridge-icon{width:36px;height:36px;display:grid;place-items:center;color:#d2a04c;border:1px solid #826538;font:800 15px/1 var(--font-mono)}.chapter-bridge strong{color:#c1baa5;font:700 11px/1 var(--font-cn)}.chapter-bridge p{margin-top:6px;font:400 11px/1.65 var(--font-cn)}.next-chapter{color:#5e6a61;font:700 9px/1 var(--font-mono);letter-spacing:.1em}@media(max-width:720px){.lab-bar,.section-heading{align-items:flex-start;flex-direction:column}.lab-bar{padding:13px 14px}.lab-status{display:none}.section-block{padding:25px 13px}.section-heading p{text-align:left}.chapter-bridge{grid-template-columns:auto 1fr;padding:18px 14px}.next-chapter{grid-column:1/-1}}@media(prefers-reduced-motion:reduce){.lab-led{box-shadow:none}}
</style>
