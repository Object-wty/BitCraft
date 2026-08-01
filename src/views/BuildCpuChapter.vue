<script setup lang="ts">
import CpuAssemblyLab from '../components/cpuAssembly/CpuAssemblyLab.vue'
</script>

<template>
  <article class="chapter-page">
    <header class="chapter-header"><div class="chapter-kicker"><span>CHAPTER // 14</span><span class="kicker-rule" /><span>FINAL BUILD · FROM LIGHT TO CPU</span></div><div class="chapter-title-row"><div><h1>把十三章知识装进同一台机箱</h1><p>这里没有新的魔法理论。把 RAM、PC、锁存器、译码器、寄存器、ALU、时钟和两条总线放入机箱，亲手接通 25 条必需线路，再让组装结果真正运行程序。</p></div><div class="chapter-badge" aria-label="第十四章，最终组装"><span>CHAPTER 14</span><strong>FINAL ASSEMBLY</strong></div></div></header>
    <CpuAssemblyLab />
  </article>
</template>

<style scoped>
.chapter-page{width:min(1500px,100%);margin:0 auto;padding:clamp(28px,4vw,60px)}.chapter-header{margin-bottom:28px}.chapter-kicker{display:flex;align-items:center;gap:12px;color:#718274;font:700 10px/1 var(--font-mono);letter-spacing:.18em}.chapter-kicker span:last-child{color:#9aae93}.kicker-rule{width:48px;height:1px;background:#37443a}.chapter-title-row{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-top:18px}.chapter-title-row h1{color:#f2ddaf;font:800 clamp(32px,4vw,54px)/1.05 var(--font-cn);letter-spacing:.05em;text-shadow:3px 3px 0 #332817}.chapter-title-row p{max-width:950px;margin-top:14px;color:#8d998f;font:400 14px/1.7 var(--font-cn);letter-spacing:.06em}.chapter-badge{min-width:168px;padding:13px 16px;color:#779071;border:1px solid #52654f;background:#0d1510;box-shadow:4px 4px 0 #050706}.chapter-badge span,.chapter-badge strong{display:block}.chapter-badge span{font:700 9px/1 var(--font-mono);letter-spacing:.16em}.chapter-badge strong{margin-top:8px;color:#b7cdb1;font:700 12px/1 var(--font-mono)}@media(max-width:680px){.chapter-page{padding:24px 14px 36px}.chapter-title-row{align-items:flex-start;flex-direction:column}.chapter-badge{display:none}}
</style>
