<script setup lang="ts">
import { MORSE_CODE } from '../lib/morse'

defineProps<{
  activeCharacter?: string
}>()

const alphabetEntries = Object.entries(MORSE_CODE).filter(([character]) => /[A-Z]/.test(character))
const digitEntries = Object.entries(MORSE_CODE).filter(([character]) => /[0-9]/.test(character))

function displayMorse(code: string) {
  return code.replaceAll('.', '·').replaceAll('-', '—')
}

function describeMorse(character: string, code: string) {
  const spokenCode = Array.from(code)
    .map((symbol) => (symbol === '.' ? '点' : '划'))
    .join('、')
  return `${character}：${spokenCode}`
}
</script>

<template>
  <section class="morse-reference" aria-labelledby="shared-morse-reference-title">
    <header class="reference-header">
      <div class="reference-title">
        <span>CODEBOOK / 代码本</span>
        <h3 id="shared-morse-reference-title">国际摩尔斯密码对照表</h3>
      </div>
      <div class="reference-legend" aria-label="点代表短按，划代表长按">
        <span><b>·</b> 短按 / 1 UNIT</span>
        <span><b>—</b> 长按 / 3 UNIT</span>
      </div>
    </header>

    <div class="reference-group">
      <div class="reference-group-title">
        <span>字母 A–Z</span>
        <span>26 LETTERS</span>
      </div>
      <div class="morse-grid">
        <div
          v-for="([character, code], index) in alphabetEntries"
          :key="character"
          class="morse-cell"
          :class="{ active: character === activeCharacter }"
          :aria-label="describeMorse(character, code)"
          data-testid="morse-letter-cell"
        >
          <span class="cell-index">{{ String(index + 1).padStart(2, '0') }}</span>
          <strong>{{ character }}</strong>
          <code>{{ displayMorse(code) }}</code>
        </div>
      </div>
    </div>

    <div class="reference-group">
      <div class="reference-group-title">
        <span>数字 0–9</span>
        <span>10 DIGITS</span>
      </div>
      <div class="morse-grid">
        <div
          v-for="([character, code], index) in digitEntries"
          :key="character"
          class="morse-cell"
          :class="{ active: character === activeCharacter }"
          :aria-label="describeMorse(character, code)"
          data-testid="morse-digit-cell"
        >
          <span class="cell-index">{{ String(index).padStart(2, '0') }}</span>
          <strong>{{ character }}</strong>
          <code>{{ displayMorse(code) }}</code>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.morse-reference {
  padding: 26px 24px 28px;
  border-top: 1px solid #354138;
  background: #090d0a;
}

.reference-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 22px;
}

.reference-title span,
.reference-group-title {
  color: #647167;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.14em;
}

.reference-title h3 {
  margin-top: 9px;
  color: #d8c9a5;
  font: 700 16px/1.25 var(--font-cn);
  letter-spacing: 0.08em;
}

.reference-legend {
  display: flex;
  gap: 18px;
  color: #69766c;
  font: 700 9px/1 var(--font-mono);
}

.reference-legend span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.reference-legend b {
  color: #e1ad52;
  font-size: 17px;
}

.reference-group + .reference-group {
  margin-top: 22px;
}

.reference-group-title {
  display: flex;
  justify-content: space-between;
  margin-bottom: 9px;
}

.reference-group-title span:last-child {
  color: #435047;
}

.morse-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(78px, 1fr));
  gap: 4px;
}

.morse-cell {
  position: relative;
  min-width: 0;
  min-height: 58px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-content: center;
  align-items: center;
  gap: 5px 9px;
  padding: 10px;
  border: 1px solid #2f3a32;
  background: #0d130f;
}

.morse-cell::after {
  content: '';
  position: absolute;
  right: 3px;
  bottom: 3px;
  width: 3px;
  height: 3px;
  background: #334037;
}

.cell-index {
  grid-column: 1 / -1;
  color: #3f4d42;
  font: 600 7px/1 var(--font-mono);
}

.morse-cell strong {
  color: #c7d1c5;
  font: 800 15px/1 var(--font-mono);
}

.morse-cell code {
  overflow: hidden;
  color: #c99949;
  font: 800 13px/1 var(--font-mono);
  letter-spacing: 0.03em;
  white-space: nowrap;
}

.morse-cell.active {
  border-color: #d19a45;
  background: #1d180f;
  box-shadow: inset 0 -2px #d19a45, 0 0 12px rgba(209, 154, 69, 0.14);
}

.morse-cell.active strong,
.morse-cell.active code {
  color: #f3c46f;
}

.morse-cell.active::after {
  background: #efb95e;
  box-shadow: 0 0 7px #efb95e;
}

@media (max-width: 680px) {
  .morse-reference {
    padding: 22px 14px;
  }

  .reference-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 14px;
  }

  .reference-legend {
    width: 100%;
    justify-content: space-between;
    gap: 10px;
  }

  .morse-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .morse-cell {
    padding: 8px;
  }
}
</style>
