<script setup lang="ts">
import AccumulatorLoop from './AccumulatorLoop.vue'
import AutomationChallenge from './AutomationChallenge.vue'
import AutomaticMachine from './AutomaticMachine.vue'
import ControlSequencer from './ControlSequencer.vue'
import ManualController from './ManualController.vue'
</script>

<template>
  <section class="automation-lab" aria-labelledby="automation-lab-title">
    <header class="lab-bar"><div class="lab-title"><span class="lab-led" aria-hidden="true" /><h2 id="automation-lab-title">AUTOMATIC_OPERATION / 自动累加实验台</h2></div><div class="lab-status"><span>MEMORY</span><strong>16 BYTE</strong><span>ACC</span><strong>8 BIT</strong><span>CONTROL</span><strong>2 PHASE</strong></div></header>

    <section class="section-block accumulator-section" aria-labelledby="accumulator-title"><header class="section-heading"><div><span>EXPERIMENT 01</span><h3 id="accumulator-title">累加器：把刚才的答案送回加法器</h3></div><p>加法器只回答现在，寄存器保存过去。把 ACC 输出反馈到加法器输入，每个时钟沿都能在旧总和上继续增加。</p></header><AccumulatorLoop /></section>

    <section class="section-block manual-section" aria-labelledby="manual-title"><header class="section-heading"><div><span>EXPERIMENT 02</span><h3 id="manual-title">先由人担任控制器</h3></div><p>按正确顺序发出 ACC_WRITE、PC_INC 和 MEM_WRITE；故意按错一次，更容易看出为什么机器需要控制电路。</p></header><ManualController /></section>

    <section class="section-block sequencer-section" aria-labelledby="sequencer-title"><header class="section-heading"><div><span>EXPERIMENT 03</span><h3 id="sequencer-title">一只总时钟，轮流分配不同脉冲</h3></div><p>控制触发器在“累加”和“地址前进”之间切换；零检测器遇到 00 时接管下一拍并让机器写回、停机。</p></header><ControlSequencer /></section>

    <section class="section-block machine-section" aria-labelledby="machine-title"><header class="section-heading"><div><span>EXPERIMENT 04</span><h3 id="machine-title">完整机器：七拍完成 03 + 05 + 07</h3></div><p>现在只需按一只 CLOCK。内存、PC、加法器、ACC 和控制器会按照同一份状态记录自动配合。</p></header><AutomaticMachine /></section>

    <section class="section-block challenge-section" aria-labelledby="automation-challenge-title"><header class="section-heading"><div><span>EXPERIMENT 05</span><h3 id="automation-challenge-title">操作任务：让机器自动算出 10 + 20 + 30</h3></div><p>先预测，再选择单步或自动运行；结果必须写回结束地址，且不能改变其他数据字节。</p></header><AutomationChallenge /></section>

    <footer class="chapter-bridge"><span class="bridge-icon" aria-hidden="true">ƒ</span><div><strong>自动机器已经会反复执行固定的加法</strong><p>下一章将加入功能选择器：同一组 A、B 输入可以选择加、减、与、异或、或和比较，并保存 Carry、Zero、Sign 标志。</p></div><span class="next-chapter">NEXT // ARITHMETIC LOGIC UNIT</span></footer>
  </section>
</template>

<style scoped>
.automation-lab{overflow:hidden;color:#aeb9ae;border:2px solid #3b493f;background:#090d0f;box-shadow:8px 8px 0 #050607}.lab-bar{min-height:54px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 18px;border-bottom:1px solid #37463c;background:#101511}.lab-title,.lab-status{display:flex;align-items:center}.lab-title{gap:10px}.lab-led{width:9px;height:9px;border:1px solid #85a07f;background:#78a26f;box-shadow:0 0 10px rgba(120,162,111,.55)}.lab-title h2,.lab-status{font:700 10px/1 var(--font-mono);letter-spacing:.12em}.lab-title h2{color:#bdc8bc}.lab-status{gap:7px;color:#5d6c62}.lab-status strong{padding:5px 7px;color:#d8a54e;border:1px solid #67512f;background:#17140d}.section-block{padding:30px 24px;border-bottom:1px solid #354238}.accumulator-section,.sequencer-section,.challenge-section{background:#090d0b}.manual-section,.machine-section{background:#0a0f0c}.section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:22px}.section-heading div>span{color:#657368;font:700 9px/1 var(--font-mono);letter-spacing:.14em}.section-heading h3{margin-top:8px;color:#d7d0b9;font:700 19px/1.2 var(--font-cn);letter-spacing:.05em}.section-heading p{max-width:510px;color:#6c786e;font:400 11px/1.65 var(--font-cn);text-align:right}.chapter-bridge{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:15px;padding:23px 24px;color:#758178;background:#10130f}.bridge-icon{width:36px;height:36px;display:grid;place-items:center;color:#d2a04c;border:1px solid #826538;font:800 15px/1 var(--font-mono)}.chapter-bridge strong{color:#c1baa5;font:700 11px/1 var(--font-cn)}.chapter-bridge p{margin-top:6px;font:400 11px/1.65 var(--font-cn)}.next-chapter{color:#5e6a61;font:700 9px/1 var(--font-mono);letter-spacing:.1em}@media(max-width:720px){.lab-bar,.section-heading{align-items:flex-start;flex-direction:column}.lab-bar{padding:13px 14px}.lab-status{display:none}.section-block{padding:25px 13px}.section-heading p{text-align:left}.chapter-bridge{grid-template-columns:auto 1fr;padding:18px 14px}.next-chapter{grid-column:1/-1}}@media(prefers-reduced-motion:reduce){.lab-led{box-shadow:none}}
</style>
