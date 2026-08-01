<script setup lang="ts">
import AddressDecoderLab from './AddressDecoderLab.vue'
import ByteHexLab from './ByteHexLab.vue'
import MemoryChallenge from './MemoryChallenge.vue'
import RamWorkbench from './RamWorkbench.vue'
import RegisterBankLab from './RegisterBankLab.vue'
</script>

<template>
  <section class="memory-lab" aria-labelledby="memory-lab-title">
    <header class="lab-bar"><div class="lab-title"><span class="lab-led" aria-hidden="true" /><h2 id="memory-lab-title">MEMORY_ARRAY / 字节、地址与存储实验台</h2></div><div class="lab-status"><span>ADDRESS</span><strong>4 BIT</strong><span>DATA</span><strong>8 BIT</strong><span>CAPACITY</span><strong>16 BYTE</strong></div></header>

    <section class="section-block byte-section" aria-labelledby="byte-title">
      <header class="section-heading"><div><span>EXPERIMENT 01</span><h3 id="byte-title">一个字节，两种更容易阅读的写法</h3></div><p>八盏灯仍然只保存 0 和 1。把它们每四位分成一组，就能用两个十六进制数字简洁地标记一个字节。</p></header>
      <ByteHexLab />
    </section>

    <section class="section-block bank-section" aria-labelledby="bank-title">
      <header class="section-heading"><div><span>EXPERIMENT 02</span><h3 id="bank-title">复制四个寄存器：新的问题是该写哪一个</h3></div><p>所有存储格都能看到同一份数据，但选择线只打开一个格。DATA、ADDRESS 和 WRITE 从这里开始各司其职。</p></header>
      <RegisterBankLab />
    </section>

    <section class="section-block decoder-section" aria-labelledby="decoder-title">
      <header class="section-heading"><div><span>EXPERIMENT 03</span><h3 id="decoder-title">地址译码：四个开关怎样选中十六个位置</h3></div><p>译码器把一个二进制编号变成十六条互斥的选择线；任何时刻都只有一格收到 SELECT=1。</p></header>
      <AddressDecoderLab />
    </section>

    <section class="section-block ram-section" aria-labelledby="ram-title">
      <header class="section-heading"><div><span>EXPERIMENT 04</span><h3 id="ram-title">16×8 RAM：地址负责找，数据负责存</h3></div><p>改变地址会立即读取，不会改写；只有 WRITE 脉冲才能把 DATA IN 覆盖进当前选中的字节。</p></header>
      <RamWorkbench />
    </section>

    <section class="section-block challenge-section" aria-labelledby="memory-challenge-title">
      <header class="section-heading"><div><span>EXPERIMENT 05</span><h3 id="memory-challenge-title">读写任务：证明每个地址保存自己的字节</h3></div><p>依次写入、返回读取和覆盖数据，亲手验证“切换地址”和“执行写入”是两种完全不同的操作。</p></header>
      <MemoryChallenge />
    </section>

    <footer class="chapter-bridge"><span class="bridge-icon" aria-hidden="true">Σ</span><div><strong>存储器已经能按地址交出一个字节</strong><p>下一章将让计数器自动产生地址，把读出的字节依次送入加法器，再将结果保存回累加器。</p></div><span class="next-chapter">NEXT // AUTOMATING ARITHMETIC</span></footer>
  </section>
</template>

<style scoped>
.memory-lab{overflow:hidden;color:#aeb9ae;border:2px solid #3b493f;background:#090d0f;box-shadow:8px 8px 0 #050607}.lab-bar{min-height:54px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 18px;border-bottom:1px solid #37463c;background:#101511}.lab-title,.lab-status{display:flex;align-items:center}.lab-title{gap:10px}.lab-led{width:9px;height:9px;border:1px solid #85a07f;background:#78a26f;box-shadow:0 0 10px rgba(120,162,111,.55)}.lab-title h2,.lab-status{font:700 10px/1 var(--font-mono);letter-spacing:.12em}.lab-title h2{color:#bdc8bc}.lab-status{gap:7px;color:#5d6c62}.lab-status strong{padding:5px 7px;color:#d8a54e;border:1px solid #67512f;background:#17140d}.section-block{padding:30px 24px;border-bottom:1px solid #354238}.byte-section,.decoder-section,.challenge-section{background:#090d0b}.bank-section,.ram-section{background:#0a0f0c}.section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:22px}.section-heading div>span{color:#657368;font:700 9px/1 var(--font-mono);letter-spacing:.14em}.section-heading h3{margin-top:8px;color:#d7d0b9;font:700 19px/1.2 var(--font-cn);letter-spacing:.05em}.section-heading p{max-width:510px;color:#6c786e;font:400 11px/1.65 var(--font-cn);text-align:right}.chapter-bridge{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:15px;padding:23px 24px;color:#758178;background:#10130f}.bridge-icon{width:36px;height:36px;display:grid;place-items:center;color:#d2a04c;border:1px solid #826538;font:800 15px/1 var(--font-mono)}.chapter-bridge strong{color:#c1baa5;font:700 11px/1 var(--font-cn)}.chapter-bridge p{margin-top:6px;font:400 11px/1.65 var(--font-cn)}.next-chapter{color:#5e6a61;font:700 9px/1 var(--font-mono);letter-spacing:.1em}@media(max-width:720px){.lab-bar,.section-heading{align-items:flex-start;flex-direction:column}.lab-bar{padding:13px 14px}.lab-status{display:none}.section-block{padding:25px 13px}.section-heading p{text-align:left}.chapter-bridge{grid-template-columns:auto 1fr;padding:18px 14px}.next-chapter{grid-column:1/-1}}@media(prefers-reduced-motion:reduce){.lab-led{box-shadow:none}}
</style>
