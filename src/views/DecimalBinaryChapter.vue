<script setup lang="ts">
import BinaryNumberLab from '../components/binary/BinaryNumberLab.vue'
</script>

<template>
  <article class="chapter-page">
    <header class="chapter-header">
      <div class="chapter-kicker">
        <span>CHAPTER // 03</span>
        <span class="kicker-rule" />
        <span>NUMBER BUS READY</span>
      </div>
      <div class="chapter-title-row">
        <div>
          <h1>十进制与二进制</h1>
          <p>十根手指习惯十进制，开关只有两种状态，所以机器选择二进制。</p>
        </div>
        <div class="chapter-badge" aria-label="第三章，十进制与二进制">
          <span>CHAPTER 03</span>
          <strong>第三章</strong>
        </div>
      </div>
    </header>

    <BinaryNumberLab />
  </article>
</template>

<style scoped>
.chapter-page {
  width: min(1440px, 100%);
  margin: 0 auto;
  padding: clamp(28px, 4vw, 60px);
}

.chapter-header {
  margin-bottom: 28px;
}

.chapter-kicker {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #718274;
  font: 700 10px/1 var(--font-mono);
  letter-spacing: 0.18em;
}

.chapter-kicker span:last-child {
  color: #8fa886;
}

.kicker-rule {
  width: 48px;
  height: 1px;
  background: #37443a;
}

.chapter-title-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-top: 18px;
}

h1 {
  color: #f2ddaf;
  font: 800 clamp(32px, 4vw, 54px)/1.05 var(--font-cn);
  letter-spacing: 0.05em;
  text-shadow: 3px 3px 0 #332817;
}

.chapter-title-row p {
  margin-top: 14px;
  color: #8d998f;
  font: 400 14px/1.7 var(--font-cn);
  letter-spacing: 0.06em;
}

.chapter-badge {
  min-width: 156px;
  padding: 13px 16px;
  color: #718173;
  border: 1px solid #3f5044;
  background: #0d1210;
  box-shadow: 4px 4px 0 #050706;
}

.chapter-badge span,
.chapter-badge strong {
  display: block;
}

.chapter-badge span {
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.16em;
}

.chapter-badge strong {
  margin-top: 8px;
  color: #b8c4b7;
  font: 600 13px/1 var(--font-cn);
}

@media (max-width: 680px) {
  .chapter-page {
    padding: 24px 14px 36px;
  }

  .chapter-title-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .chapter-badge {
    display: none;
  }
}
</style>
