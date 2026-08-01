<script setup lang="ts">
import TelegraphRelaySimulator from '../components/telegraph/TelegraphRelaySimulator.vue'
</script>

<template>
  <article class="chapter-page">
    <header class="chapter-header">
      <div class="chapter-kicker">
        <span>CHAPTER // 02</span>
        <span class="kicker-rule" />
        <span>LINE CONNECTED</span>
      </div>
      <div class="chapter-title-row">
        <div>
          <h1>电报机与继电器</h1>
          <p>一次按键，让远方的电磁铁替你再按一次开关。</p>
        </div>
        <div class="chapter-badge" aria-label="第二章，电报机与继电器">
          <span>CHAPTER 02</span>
          <strong>第二章</strong>
        </div>
      </div>
    </header>

    <TelegraphRelaySimulator />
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
  color: #b28548;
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
  border: 1px solid #55482f;
  color: #88704a;
  background: #12100c;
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
  color: #c5b596;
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
