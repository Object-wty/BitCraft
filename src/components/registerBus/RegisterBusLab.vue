<script setup lang="ts">
import HlAddressLab from './HlAddressLab.vue'
import RegisterArrayLab from './RegisterArrayLab.vue'
import RegisterBusChallenge from './RegisterBusChallenge.vue'
import TriStateBusLab from './TriStateBusLab.vue'
</script>

<template>
  <section class="register-bus-lab" aria-labelledby="register-bus-lab-title">
    <header class="lab-bar"><div class="lab-title"><span class="lab-led" aria-hidden="true" /><h2 id="register-bus-lab-title">REGISTER_ARRAY / DATA &amp; ADDRESS BUS LAB</h2></div><div class="lab-status"><span>REGISTERS</span><strong>A B C D E H L</strong><span>DATA</span><strong>8 BIT</strong><span>ADDRESS</span><strong>16 BIT</strong></div></header>

    <section class="section-block" aria-labelledby="tri-state-title">
      <header class="section-heading"><div><span>EXPERIMENT 01</span><h3 id="tri-state-title">总线不是记忆：它只是许多部件共用的八根线</h3></div><p>三态缓冲器让未被选中的部件真正退出线路。先观察 Z，再让一个来源说话，最后安全地观察两个来源同时说话为什么会冲突。</p></header>
      <TriStateBusLab />
    </section>

    <section class="section-block alternate" aria-labelledby="register-array-title">
      <header class="section-heading"><div><span>EXPERIMENT 02</span><h3 id="register-array-title">七个寄存器：一次只能有一个说话、一个接收</h3></div><p>A、B、C、D、E、H、L 共享数据总线。OUTPUT SELECT 决定来源，INPUT SELECT 决定目标，CLOCK 才把线路上的字节保存下来。</p></header>
      <RegisterArrayLab />
    </section>

    <section class="section-block" aria-labelledby="hl-address-title">
      <header class="section-heading"><div><span>EXPERIMENT 03</span><h3 id="hl-address-title">H 与 L 合成地址，再交给 16 位递增器</h3></div><p>H、L 各自仍是一个字节；组合后成为 HL 地址对。沿着控制信号手动走一遍，理解地址为什么能加一或减一，而不是凭空变化。</p></header>
      <HlAddressLab />
    </section>

    <section class="section-block alternate" aria-labelledby="bus-challenge-title">
      <header class="section-heading"><div><span>EXPERIMENT 04</span><h3 id="bus-challenge-title">章节验收：把来源、总线、目标和时钟排成正确顺序</h3></div><p>六个固定检查点覆盖 Z 状态、写入 B、B→D、HL 地址、地址递增和总线冲突；错误不扣分。</p></header>
      <RegisterBusChallenge />
    </section>

    <footer class="chapter-bridge"><span class="bridge-icon" aria-hidden="true">⇥</span><div><strong>部件已经能共享线路，但还缺少一个真正的指挥者</strong><p>下一章才进入原书第 23 章：用控制信号组织取指和执行。操作码、指令译码器与完整 CPU 不属于本章。</p></div><span class="next-chapter">NEXT // CPU CONTROL SIGNALS</span></footer>
  </section>
</template>

<style scoped>
.register-bus-lab{overflow:hidden;color:#aeb9ae;border:2px solid #3b493f;background:#090d0f;box-shadow:8px 8px 0 #050607}.lab-bar{min-height:54px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 18px;border-bottom:1px solid #37463c;background:#101511}.lab-title,.lab-status{display:flex;align-items:center}.lab-title{gap:10px}.lab-led{width:9px;height:9px;border:1px solid #85a07f;background:#78a26f;box-shadow:0 0 10px rgba(120,162,111,.55)}.lab-title h2,.lab-status{font:700 10px/1 var(--font-mono);letter-spacing:.12em}.lab-title h2{color:#bdc8bc}.lab-status{gap:7px;color:#5d6c62}.lab-status strong{padding:5px 7px;color:#d8a54e;border:1px solid #67512f;background:#17140d}.section-block{padding:30px 24px;border-bottom:1px solid #354238;background:#090d0b}.section-block.alternate{background:#0a0f0c}.section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:22px}.section-heading div>span{color:#657368;font:700 9px/1 var(--font-mono);letter-spacing:.14em}.section-heading h3{margin-top:8px;color:#d7d0b9;font:700 19px/1.25 var(--font-cn);letter-spacing:.05em}.section-heading p{max-width:530px;color:#6c786e;font:400 11px/1.65 var(--font-cn);text-align:right}.chapter-bridge{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:15px;padding:23px 24px;color:#758178;background:#10130f}.bridge-icon{width:36px;height:36px;display:grid;place-items:center;color:#d2a04c;border:1px solid #826538;font:800 15px/1 var(--font-mono)}.chapter-bridge strong{color:#c1baa5;font:700 11px/1 var(--font-cn)}.chapter-bridge p{margin-top:6px;font:400 11px/1.65 var(--font-cn)}.next-chapter{color:#5e6a61;font:700 9px/1 var(--font-mono);letter-spacing:.1em}@media(max-width:720px){.lab-bar,.section-heading{align-items:flex-start;flex-direction:column}.lab-bar{padding:13px 14px}.lab-status{display:none}.section-block{padding:25px 13px}.section-heading p{text-align:left}.chapter-bridge{grid-template-columns:auto 1fr;padding:18px 14px}.next-chapter{grid-column:1/-1}}@media(prefers-reduced-motion:reduce){.lab-led{box-shadow:none}}
</style>
