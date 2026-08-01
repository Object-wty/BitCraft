<script setup lang="ts">
import BinaryCounter from './BinaryCounter.vue'
import ByteRegister from './ByteRegister.vue'
import ClockBasics from './ClockBasics.vue'
import ClockChallenge from './ClockChallenge.vue'
</script>

<template>
  <section class="clock-lab" aria-labelledby="clock-lab-title">
    <header class="lab-bar">
      <div class="lab-title"><span class="lab-led" aria-hidden="true" /><h2 id="clock-lab-title">CLOCK_FLIP_FLOPS / 时钟与边沿触发实验台</h2></div>
      <div class="bus-status"><span>CLOCK</span><strong>LOW</strong><span>EDGE BUS</span><strong>ARMED</strong></div>
    </header>

    <ClockBasics />

    <section class="section-block register-section" aria-labelledby="register-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 04</span><h3 id="register-title">8 位寄存器：一个上升沿同时保存一个字节</h3></div>
        <p>把 8 个 D 触发器并排放置并共用 CLOCK。输入可以提前准备，只有按下 CLOCK ↑，八位输出才会一起更新。</p>
      </header>
      <ByteRegister />
    </section>

    <section class="section-block counter-section" aria-labelledby="counter-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 05</span><h3 id="counter-title">4 位计数器：让保存结果成为下一次输入</h3></div>
        <p>每个 CLOCK ↑ 都在旧状态上加 1，再把新状态写回四个触发器；这就是时钟驱动的状态机雏形。</p>
      </header>
      <BinaryCounter />
    </section>

    <section class="section-block challenge-section" aria-labelledby="clock-challenge-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 06</span><h3 id="clock-challenge-title">操作任务：证明寄存器只听上升沿</h3></div>
        <p>先保存 1010，再把输入改成 0101；只要不按 CLOCK，寄存器就必须继续保存旧值。</p>
      </header>
      <ClockChallenge />
    </section>

    <footer class="chapter-bridge">
      <span class="bridge-icon" aria-hidden="true">↑</span>
      <div><strong>已经能在同一时刻保存一个字节</strong><p>下一步将复制寄存器并加入地址选择：从“一份保存值”扩展成可以读写许多字节的存储器。</p></div>
      <span class="next-chapter">NEXT // MEMORY ARRAYS</span>
    </footer>
  </section>
</template>

<style scoped>
.clock-lab{overflow:hidden;color:#aeb9ae;border:2px solid #3b493f;background:#090d0f;box-shadow:8px 8px 0 #050607}.lab-bar{min-height:54px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 18px;border-bottom:1px solid #37463c;background:#101511}.lab-title,.bus-status{display:flex;align-items:center}.lab-title{gap:10px}.lab-led{width:9px;height:9px;border:1px solid #85a07f;background:#78a26f;box-shadow:0 0 10px rgba(120,162,111,.55)}.lab-title h2,.bus-status{font:700 10px/1 var(--font-mono);letter-spacing:.12em}.lab-title h2{color:#bdc8bc}.bus-status{gap:8px;color:#5d6c62}.bus-status strong{padding:5px 7px;color:#d8a54e;border:1px solid #67512f;background:#17140d}.section-block{padding:30px 24px;border-bottom:1px solid #354238}.register-section,.challenge-section{background:#090d0b}.counter-section{background:#0a0f0c}.section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:22px}.section-heading div>span{color:#657368;font:700 9px/1 var(--font-mono);letter-spacing:.14em}.section-heading h3{margin-top:8px;color:#d7d0b9;font:700 19px/1.2 var(--font-cn);letter-spacing:.05em}.section-heading p{max-width:510px;color:#6c786e;font:400 11px/1.65 var(--font-cn);text-align:right}.chapter-bridge{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:15px;padding:23px 24px;color:#758178;background:#10130f}.bridge-icon{width:36px;height:36px;display:grid;place-items:center;color:#d2a04c;border:1px solid #826538;font:800 16px/1 var(--font-mono)}.chapter-bridge strong{color:#c1baa5;font:700 11px/1 var(--font-cn)}.chapter-bridge p{margin-top:6px;font:400 11px/1.65 var(--font-cn)}.next-chapter{color:#5e6a61;font:700 9px/1 var(--font-mono);letter-spacing:.1em}@media(max-width:720px){.lab-bar,.section-heading{align-items:flex-start;flex-direction:column}.lab-bar{padding:13px 14px}.bus-status{display:none}.section-block{padding:25px 13px}.section-heading p{text-align:left}.chapter-bridge{grid-template-columns:auto 1fr;padding:18px 14px}.next-chapter{grid-column:1/-1}}@media(prefers-reduced-motion:reduce){.lab-led{box-shadow:none}}
</style>

