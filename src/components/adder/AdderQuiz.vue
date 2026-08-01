<script setup lang="ts">
import { computed, ref } from 'vue'

interface QuizQuestion {
  prompt: string
  context: string
  options: string[]
  correctIndex: number
  explanation: string
}

const questions: QuizQuestion[] = [
  {
    prompt: '单个全加器收到 A=1、B=1、CI=0，会输出什么？',
    context: '这一列一共收到两颗 1。',
    options: ['S=0，CO=1', 'S=1，CO=0', 'S=1，CO=1'],
    correctIndex: 0,
    explanation: '两颗 1 正好组成二进制 10：本列留下 S=0，并向左送出 CO=1。',
  },
  {
    prompt: '两个全加器组成两位加法器时，哪条线必须连接？',
    context: 'FA0 负责最低位，FA1 负责高一位。',
    options: ['FA0.S → FA1.A', 'FA0.CO → FA1.CI', 'FA1.CO → FA0.CI'],
    correctIndex: 1,
    explanation: '低位产生的进位必须交给高位，所以 FA0 的 CO 连接 FA1 的 CI。',
  },
  {
    prompt: '二进制 11₂ + 11₂ 的十进制结果是多少？',
    context: '11₂ 等于十进制 3。',
    options: ['4', '6', '22'],
    correctIndex: 1,
    explanation: '11₂ 是 3，因此 3 + 3 = 6；二进制结果写作 110₂。',
  },
  {
    prompt: '把机器从 2 位扩展到 8 位后，单个输入最大可以是多少？',
    context: '8 位全部打开就是 11111111₂。',
    options: ['8', '16', '255'],
    correctIndex: 2,
    explanation: '八个位权相加是 128+64+32+16+8+4+2+1=255。',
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
  <div class="adder-quiz" data-testid="adder-quiz">
    <template v-if="!completed">
      <header>
        <div><span>CHECKPOINT {{ questionIndex + 1 }} / {{ questions.length }}</span><strong>位数与进位小测验</strong></div>
        <div class="quiz-dots" aria-hidden="true"><i v-for="(_, index) in questions" :key="index" :class="{ done: index < questionIndex, active: index === questionIndex }" /></div>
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
          :data-testid="`quiz-option-${index}`"
          @click="chooseAnswer(index)"
        ><span>0{{ index + 1 }}</span><strong>{{ option }}</strong></button>
      </div>

      <div class="quiz-feedback" :class="{ correct, wrong: selectedIndex !== null && !correct }" aria-live="polite">
        <template v-if="selectedIndex === null">
          <span>等待选择</span><p>选择一个答案，错误不会扣分。</p>
        </template>
        <template v-else-if="correct">
          <span>✓ 回答正确</span><p>{{ question.explanation }}</p>
          <button type="button" data-testid="quiz-next" @click="nextQuestion">{{ questionIndex === questions.length - 1 ? '完成测验' : '下一题' }}</button>
        </template>
        <template v-else>
          <span>再想一下</span><p>回到上面的结构，找出负责“本列结果”和“交给左边”的两种输出。</p>
        </template>
      </div>
    </template>

    <div v-else class="quiz-complete" data-testid="quiz-complete">
      <span>CHECKPOINT PASSED</span>
      <strong>你已经看懂了全加器如何从一个扩展成多个。</strong>
      <p>一个全加器计算一列；CO 连接左边的 CI；增加位数就是复制同样的全加器，并延长这条进位链。</p>
      <button type="button" @click="restart">再测一次</button>
    </div>
  </div>
</template>

<style scoped>
.adder-quiz {
  border: 1px solid #3c4a40;
  background: #090e0b;
  box-shadow: 5px 5px 0 #050705;
}

.adder-quiz > header {
  min-height: 66px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 0 16px;
  border-bottom: 1px solid #344139;
  background: #101611;
}

.adder-quiz > header > div:first-child { display: grid; gap: 7px; }
.adder-quiz header span,
.question-card > span,
.quiz-complete > span {
  color: #5f6e63;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: .12em;
}

.adder-quiz header strong { color: #c8c7b4; font: 700 12px/1.3 var(--font-cn); }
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
.answer-grid button > span { width: 29px; height: 29px; display: grid; place-items: center; border: 1px solid #526057; font: 800 8px/1 var(--font-mono); }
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
.quiz-complete button { min-height: 38px; padding: 0 13px; color: #201608; border: 1px solid #e0aa4e; background: #cd9139; font: 700 9px/1 var(--font-cn); box-shadow: 2px 2px 0 #050705; }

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
.quiz-complete p { max-width: 620px; color: #718077; font: 600 11px/1.7 var(--font-cn); }

@media (max-width: 720px) {
  .adder-quiz > header { align-items: flex-start; flex-direction: column; padding: 14px; }
  .answer-grid { grid-template-columns: 1fr; }
  .quiz-feedback { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .quiz-dots i.active { box-shadow: none; }
}
</style>
