<script setup lang="ts">
import { computed, ref } from 'vue'

interface QuizQuestion {
  prompt: string
  context: string
  options: string[]
  correctIndex: number
  explanation: string
  retryHint: string
}

const questions: QuizQuestion[] = [
  {
    prompt: '一位减法 0 − 1 会输出什么？',
    context: '当前列不够减，需要向左边借一个高位。',
    options: ['D=0，BO=0', 'D=1，BO=1', 'D=0，BO=1'],
    correctIndex: 1,
    explanation: '借来的一个高位在当前列价值为 2：2−1=1，所以本列 D=1，同时 BO=1。',
    retryHint: '想一想：借来的 1 到了当前列，会变成几个单位？',
  },
  {
    prompt: '全减器中 A=0、B=0、BI=1，为什么 D=1、BO=1？',
    context: 'BI 表示右边低位已经向本列借走了一个单位。',
    options: ['借来 2，再减去 BI 的 1', 'BI 会自动变成 0', 'BO 和 D 总是相同'],
    correctIndex: 0,
    explanation: '本列守恒式是 0+2×1−0−1=1：向左借来 2，偿还 BI 的 1 后还剩 D=1。',
    retryHint: '把 BO=1 代入 A + 2×BO − B − BI = D。',
  },
  {
    prompt: '两个全减器组成两位减法器时，哪条线必须连接？',
    context: 'FS0 负责最低位，FS1 负责高一位。',
    options: ['FS0.D → FS1.A', 'FS1.BO → FS0.BI', 'FS0.BO → FS1.BI'],
    correctIndex: 2,
    explanation: '低位向左借位，因此 FS0 的 BO 必须交给高位 FS1 的 BI。',
    retryHint: '借位总是从右边低位传向左边高位。',
  },
  {
    prompt: '多位减法结束后，最终 BO=1 表示什么？',
    context: '例如 4 位机器计算 0000₂−0001₂。',
    options: ['结果一定等于 1', '发生无符号欠位，原始位值要减去 2ⁿ', '机器多产生了一位结果'],
    correctIndex: 1,
    explanation: '最高位仍向机器外借位。4 位原始输出 1111₂ 是 15，真实结果为 15−16=−1。',
    retryHint: '最终 BO 不是普通结果位，它表示最高位仍然欠一个 2ⁿ。',
  },
]

const questionIndex = ref(0)
const selectedIndex = ref<number | null>(null)
const correct = ref(false)
const completed = ref(false)
const question = computed(() => questions[questionIndex.value]!)

function chooseAnswer(index: number) {
  selectedIndex.value = index
  correct.value = index === question.value.correctIndex
}

function nextQuestion() {
  if (!correct.value) return
  if (questionIndex.value === questions.length - 1) {
    completed.value = true
    return
  }
  questionIndex.value += 1
  selectedIndex.value = null
  correct.value = false
}

function restart() {
  questionIndex.value = 0
  selectedIndex.value = null
  correct.value = false
  completed.value = false
}
</script>

<template>
  <div class="subtractor-quiz" data-testid="subtractor-quiz">
    <template v-if="!completed">
      <header>
        <div><span>CHECKPOINT {{ questionIndex + 1 }} / {{ questions.length }}</span><strong>借位与位数小测验</strong></div>
        <div class="quiz-dots" aria-hidden="true">
          <i v-for="(_, index) in questions" :key="index" :class="{ done: index < questionIndex, active: index === questionIndex }" />
        </div>
      </header>

      <div class="question-card">
        <span>QUESTION 0{{ questionIndex + 1 }}</span>
        <h4>{{ question.prompt }}</h4>
        <p>{{ question.context }}</p>
      </div>

      <div class="answer-grid">
        <button
          v-for="(option, index) in question.options"
          :key="option"
          type="button"
          :class="{
            selected: selectedIndex === index,
            correct: selectedIndex === index && correct,
            wrong: selectedIndex === index && !correct,
          }"
          :aria-pressed="selectedIndex === index"
          :data-testid="`sub-quiz-option-${index}`"
          @click="chooseAnswer(index)"
        ><span>0{{ index + 1 }}</span><strong>{{ option }}</strong></button>
      </div>

      <div class="quiz-feedback" :class="{ correct, wrong: selectedIndex !== null && !correct }" aria-live="polite">
        <template v-if="selectedIndex === null">
          <span>等待选择</span><p>选择一个答案，错误不会扣分。</p>
        </template>
        <template v-else-if="correct">
          <span>✓ 回答正确</span><p>{{ question.explanation }}</p>
          <button type="button" data-testid="sub-quiz-next" @click="nextQuestion">{{ questionIndex === questions.length - 1 ? '完成测验' : '下一题' }}</button>
        </template>
        <template v-else>
          <span>再想一下</span><p>{{ question.retryHint }}</p>
        </template>
      </div>
    </template>

    <div v-else class="quiz-complete" data-testid="sub-quiz-complete">
      <span>CHECKPOINT PASSED</span>
      <strong>你已经看懂了全减器如何从一个扩展成多个。</strong>
      <p>一个全减器处理一列；BO 连接左边的 BI；增加位数就是复制同样的全减器，并延长这条借位链。</p>
      <button type="button" @click="restart">再测一次</button>
    </div>
  </div>
</template>

<style scoped>
.subtractor-quiz {
  border: 1px solid #3c4a40;
  background: #090e0b;
  box-shadow: 5px 5px 0 #050705;
}
.subtractor-quiz > header {
  min-height: 66px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 0 16px;
  border-bottom: 1px solid #344139;
  background: #101611;
}
.subtractor-quiz > header > div:first-child { display: grid; gap: 7px; }
.subtractor-quiz header span,
.question-card > span,
.quiz-complete > span {
  color: #5f6e63;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: .12em;
}
.subtractor-quiz header strong { color: #c8c7b4; font: 700 12px/1.3 var(--font-cn); }
.quiz-dots { display: flex; gap: 6px; }
.quiz-dots i { width: 22px; height: 5px; background: #39463d; }
.quiz-dots i.done { background: #708f68; }
.quiz-dots i.active { background: #dfa74a; box-shadow: 0 0 8px rgba(220, 163, 72, .45); }
.question-card {
  min-height: 150px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 12px;
  padding: 25px;
  border-bottom: 1px solid #303c34;
  background: radial-gradient(circle, rgba(119, 151, 105, .08), transparent 58%), #080d0a;
  text-align: center;
}
.question-card h4 { color: #d2c8a7; font: 700 18px/1.45 var(--font-cn); }
.question-card p { color: #718077; font: 600 10px/1.5 var(--font-cn); }
.answer-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 14px;
}
.answer-grid button {
  min-height: 85px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 12px;
  padding: 12px;
  color: #78867c;
  border: 1px solid #3c493f;
  background: #0d130f;
  text-align: left;
}
.answer-grid button:hover,
.answer-grid button:focus-visible { color: #d7aa57; border-color: #8e6b38; outline: none; }
.answer-grid button > span {
  width: 29px;
  height: 29px;
  display: grid;
  place-items: center;
  border: 1px solid #526057;
  font: 800 8px/1 var(--font-mono);
}
.answer-grid button > strong { font: 700 11px/1.4 var(--font-cn); }
.answer-grid button.selected { border-color: #9b733a; }
.answer-grid button.correct { color: #b9d3b1; border-color: #78956f; background: #111a12; box-shadow: inset 0 -3px #719068; }
.answer-grid button.wrong { color: #d28a78; border-color: #8a5548; background: #19100e; }
.quiz-feedback {
  min-height: 76px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 13px;
  padding: 12px 15px;
  border-top: 1px solid #344139;
  background: #0f1511;
}
.quiz-feedback > span { color: #75827a; font: 800 8px/1 var(--font-cn); }
.quiz-feedback p { color: #65736a; font: 600 9px/1.5 var(--font-cn); }
.quiz-feedback.correct > span { color: #8fb187; }
.quiz-feedback.wrong > span { color: #c77a69; }
.quiz-feedback button,
.quiz-complete button {
  min-height: 38px;
  padding: 0 13px;
  color: #201608;
  border: 1px solid #e0aa4e;
  background: #cd9139;
  font: 700 9px/1 var(--font-cn);
  box-shadow: 2px 2px 0 #050705;
}
.quiz-complete {
  min-height: 330px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 14px;
  padding: 30px;
  background: radial-gradient(circle, rgba(110, 145, 100, .14), transparent 58%), #0a100c;
  text-align: center;
}
.quiz-complete > strong { color: #d5c79d; font: 700 20px/1.4 var(--font-cn); }
.quiz-complete p { max-width: 650px; color: #718077; font: 600 11px/1.7 var(--font-cn); }

@media (max-width: 720px) {
  .subtractor-quiz > header { align-items: flex-start; flex-direction: column; padding: 14px; }
  .answer-grid { grid-template-columns: 1fr; }
  .quiz-feedback { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .quiz-dots i.active { box-shadow: none; }
}
</style>

