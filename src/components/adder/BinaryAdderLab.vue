<script setup lang="ts">
import SmallAdderLessons from './SmallAdderLessons.vue'
import ExpandableAdderMachine from './ExpandableAdderMachine.vue'
import AdderQuiz from './AdderQuiz.vue'
</script>

<template>
  <section class="adder-lab" aria-labelledby="adder-lab-title">
    <header class="lab-bar">
      <div class="lab-title"><span class="lab-led" aria-hidden="true" /><h2 id="adder-lab-title">BINARY_ADDER / 二进制加法器实验台</h2></div>
      <div class="bus-status"><span>GATES</span><strong>ONLINE</strong><span>CARRY BUS</span><strong>READY</strong></div>
    </header>

    <SmallAdderLessons />

    <section class="section-block expandable-section" aria-labelledby="expandable-adder-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 04</span><h3 id="expandable-adder-title">从 2 位开始：亲眼看着机器变宽</h3></div>
        <p>先用两个全加器计算 A1A0 + B1B0，再点击加号扩展到 3、4、8 位。</p>
      </header>
      <ExpandableAdderMachine />
    </section>

    <section class="section-block quiz-section" aria-labelledby="quiz-title">
      <header class="section-heading">
        <div><span>EXPERIMENT 05</span><h3 id="quiz-title">章节测验：位数、结果和进位链</h3></div>
        <p>用四道短题确认你理解的不是某一台机器，而是所有行波加法器共同的扩展规则。</p>
      </header>
      <AdderQuiz />
    </section>

    <footer class="chapter-bridge">
      <span class="bridge-icon" aria-hidden="true">Σ</span>
      <div><strong>会计算，还不等于是一台计算机</strong><p>如果把结果保存下来，并再次送回加法器输入，电路就会走向累加器、寄存器与 CPU 数据通路。</p></div>
      <span class="next-chapter">NEXT // STORE THE RESULT</span>
    </footer>
  </section>
</template>

<style scoped>
.adder-lab {
  overflow: hidden;
  color: #aeb9ae;
  border: 2px solid #3b493f;
  background: #090d0f;
  box-shadow: 8px 8px 0 #050607;
}

.lab-bar {
  min-height: 54px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 0 18px;
  border-bottom: 1px solid #37463c;
  background: #101511;
}

.lab-title,
.bus-status { display: flex; align-items: center; }
.lab-title { gap: 10px; }
.lab-led { width: 9px; height: 9px; border: 1px solid #85a07f; background: #78a26f; box-shadow: 0 0 10px rgba(120, 162, 111, .55); }
.lab-title h2,
.bus-status { font: 700 10px/1 var(--font-mono); letter-spacing: .12em; }
.lab-title h2 { color: #bdc8bc; }
.bus-status { gap: 8px; color: #5d6c62; }
.bus-status strong { padding: 5px 7px; color: #d8a54e; border: 1px solid #67512f; background: #17140d; }

.section-block { padding: 30px 24px; border-bottom: 1px solid #354238; }
.expandable-section { background: #0a0f0c; }
.quiz-section { background: #090d0b; }

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 22px;
}

.section-heading div > span { color: #657368; font: 700 9px/1 var(--font-mono); letter-spacing: .14em; }
.section-heading h3 { margin-top: 8px; color: #d7d0b9; font: 700 19px/1.2 var(--font-cn); letter-spacing: .05em; }
.section-heading p { max-width: 490px; color: #6c786e; font: 400 11px/1.65 var(--font-cn); text-align: right; }

.chapter-bridge {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 15px;
  padding: 23px 24px;
  color: #758178;
  background: #10130f;
}

.bridge-icon { width: 36px; height: 36px; display: grid; place-items: center; color: #d2a04c; border: 1px solid #826538; font: 800 16px/1 var(--font-mono); }
.chapter-bridge strong { color: #c1baa5; font: 700 11px/1 var(--font-cn); }
.chapter-bridge p { margin-top: 6px; font: 400 11px/1.65 var(--font-cn); }
.next-chapter { color: #5e6a61; font: 700 9px/1 var(--font-mono); letter-spacing: .1em; }

@media (max-width: 720px) {
  .lab-bar,
  .section-heading { align-items: flex-start; flex-direction: column; }
  .lab-bar { padding: 13px 14px; }
  .section-block { padding: 25px 13px; }
  .section-heading p { text-align: left; }
  .bus-status { display: none; }
  .chapter-bridge { grid-template-columns: auto 1fr; padding: 18px 14px; }
  .next-chapter { grid-column: 1 / -1; }
}
</style>
