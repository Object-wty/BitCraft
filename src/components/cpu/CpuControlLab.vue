<script setup lang="ts">
import AdiWalkthrough from './AdiWalkthrough.vue'
import CpuArchitectureLab from './CpuArchitectureLab.vue'
import CpuChallenge from './CpuChallenge.vue'
import CpuMachine from './CpuMachine.vue'
import FetchCycleLab from './FetchCycleLab.vue'
import InstructionDecoderLab from './InstructionDecoderLab.vue'
</script>

<template>
  <section class="cpu-control-lab" aria-labelledby="cpu-control-lab-title">
    <header class="lab-bar"><div class="lab-title"><span class="lab-led" aria-hidden="true" /><h2 id="cpu-control-lab-title">CPU_CONTROL / FETCH · DECODE · EXECUTE</h2></div><div class="lab-status"><span>OPCODES</span><strong>5</strong><span>DATA</span><strong>8 BIT</strong><span>ADDRESS</span><strong>16 BIT</strong><span>RAM</span><strong>64 KiB</strong></div></header>

    <section class="section-block" aria-labelledby="architecture-title"><header class="section-heading"><div><span>EXPERIMENT 01</span><h3 id="architecture-title">CPU 不是新魔法：只是把已经做过的盒子接起来</h3></div><p>点击 RAM、PC、IR、译码器、寄存器、ALU 和时钟，确认每个部件保存什么；三种线路承担完全不同的责任。</p></header><CpuArchitectureLab /></section>

    <section class="section-block alternate" aria-labelledby="fetch-title"><header class="section-heading"><div><span>EXPERIMENT 02</span><h3 id="fetch-title">第一次取指：从地址 0000 把 C6 搬进指令锁存器</h3></div><p>把一次取指拆成五个可以倒退查看的微操作。每一步都明确谁在说话、总线是什么、谁在时钟沿接收。</p></header><FetchCycleLab /></section>

    <section class="section-block" aria-labelledby="decoder-title"><header class="section-heading"><div><span>EXPERIMENT 03</span><h3 id="decoder-title">一个操作码，怎样展开成一串控制脉冲</h3></div><p>本章只实现五条真实 8080 指令。控制矩阵代替巨大的门电路，并保留每条指令真实需要的一至三个字节。</p></header><InstructionDecoderLab /></section>

    <section class="section-block alternate" aria-labelledby="adi-title"><header class="section-heading"><div><span>EXPERIMENT 04</span><h3 id="adi-title">完整拆解 ADI：88 + C4 为什么得到 4C 和 Carry</h3></div><p>六个微操作从取出 C6 开始，到 ALU 输出由 ACC 保存结束；已执行的时间轴不会消失，可以返回检查任意一步。</p></header><AdiWalkthrough /></section>

    <section class="section-block" aria-labelledby="cpu-machine-title"><header class="section-heading"><div><span>EXPERIMENT 05</span><h3 id="cpu-machine-title">完整 CPU：逐字节运行 5000 + 2500 程序</h3></div><p>在 64 KiB 地址空间中执行 MVI、ADI、ACI、STA 和 HLT，把低字节 4C 与高字节 1D 写入内存，得到十进制 7500。</p></header><CpuMachine /></section>

    <section class="section-block alternate" aria-labelledby="cpu-challenge-title"><header class="section-heading"><div><span>EXPERIMENT 06</span><h3 id="cpu-challenge-title">章节验收：取指、译码、执行与停机</h3></div><p>前五关确认每条路径的原因，最后一关运行同一份 CPU 模型；只有真正写出 1D4C 并执行 HLT 才算通过。</p></header><CpuChallenge /></section>

    <footer class="chapter-bridge"><span class="bridge-icon" aria-hidden="true">▦</span><div><strong>CPU 已经能运行；BitCraft 只剩最后一章</strong><p>下一章不再添加新理论，而是把 RAM、PC、IR、译码器、ALU、寄存器和总线变成可拖放部件。组装出的机器必须亲自算出 7500。</p></div><span class="next-chapter">FINAL // BUILD A CPU</span></footer>
  </section>
</template>

<style scoped>
.cpu-control-lab{overflow:hidden;color:#aeb9ae;border:2px solid #3b493f;background:#090d0f;box-shadow:8px 8px 0 #050607}.lab-bar{min-height:54px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 18px;border-bottom:1px solid #37463c;background:#101511}.lab-title,.lab-status{display:flex;align-items:center}.lab-title{gap:10px}.lab-led{width:9px;height:9px;border:1px solid #85a07f;background:#78a26f;box-shadow:0 0 10px rgba(120,162,111,.55)}.lab-title h2,.lab-status{font:700 10px/1 var(--font-mono);letter-spacing:.12em}.lab-title h2{color:#bdc8bc}.lab-status{gap:7px;color:#5d6c62}.lab-status strong{padding:5px 7px;color:#d8a54e;border:1px solid #67512f;background:#17140d}.section-block{padding:30px 24px;border-bottom:1px solid #354238;background:#090d0b}.section-block.alternate{background:#0a0f0c}.section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:22px}.section-heading div>span{color:#657368;font:700 9px/1 var(--font-mono);letter-spacing:.14em}.section-heading h3{margin-top:8px;color:#d7d0b9;font:700 19px/1.25 var(--font-cn);letter-spacing:.05em}.section-heading p{max-width:540px;color:#6c786e;font:400 11px/1.65 var(--font-cn);text-align:right}.chapter-bridge{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:15px;padding:23px 24px;color:#758178;background:#10130f}.bridge-icon{width:36px;height:36px;display:grid;place-items:center;color:#d2a04c;border:1px solid #826538;font:800 15px/1 var(--font-mono)}.chapter-bridge strong{color:#c1baa5;font:700 11px/1 var(--font-cn)}.chapter-bridge p{margin-top:6px;font:400 11px/1.65 var(--font-cn)}.next-chapter{color:#5e6a61;font:700 9px/1 var(--font-mono);letter-spacing:.1em}@media(max-width:720px){.lab-bar,.section-heading{align-items:flex-start;flex-direction:column}.lab-bar{padding:13px 14px}.lab-status{display:none}.section-block{padding:25px 13px}.section-heading p{text-align:left}.chapter-bridge{grid-template-columns:auto 1fr;padding:18px 14px}.next-chapter{grid-column:1/-1}}@media(prefers-reduced-motion:reduce){.lab-led{box-shadow:none}}
</style>
