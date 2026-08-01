<script setup lang="ts">
import { computed, ref } from 'vue'

interface ChallengeTask {
  label: string
  prompt: string
  diagram: string
  choices: string[]
  answer: number
  reason: string
}

const tasks: ChallengeTask[] = [
  {
    label: 'TRI-STATE',
    prompt: '两个输出都没有启用时，总线上的 Z 表示什么？',
    diagram: 'A=Z · B=Z → BUS=ZZZZ ZZZZ',
    choices: ['八位数字 0', '输出与线路断开', '总线已经保存旧值'],
    answer: 1,
    reason: 'Z 是高阻态，也就是暂时退出公共线路；总线没有保存能力。',
  },
  {
    label: 'WRITE B',
    prompt: 'DATA IN 已把 2A 放上总线，B 也已被选中；最后还缺什么？',
    diagram: 'DATA IN=2A → BUS=2A → B [?]',
    choices: ['再选择一次 DATA IN', '给 B 一个 RA CLOCK 上升沿', '打开 HL ENABLE'],
    answer: 1,
    reason: '选择只是准备接收；寄存器只在时钟沿把总线字节保存下来。',
  },
  {
    label: 'COPY B → D',
    prompt: '哪一组控制能复制 B 到 D，并让 B 保持不变？',
    diagram: 'B=2A → BUS → D',
    choices: ['OUTPUT=B，INPUT=D，再按 RA CLOCK', 'OUTPUT=D，INPUT=B，不按时钟', '同时启用 B 和 D 输出'],
    answer: 0,
    reason: 'B 只负责驱动总线，D 在时钟沿保存；读取不会清空 B。',
  },
  {
    label: 'HL PAIR',
    prompt: '要让 HL 表示地址 1234，H 和 L 应分别保存什么？',
    diagram: 'HL = H × 256 + L',
    choices: ['H=34，L=12', 'H=12，L=34', 'H=12，L=12'],
    answer: 1,
    reason: 'H 保存地址的高八位 12，L 保存低八位 34。',
  },
  {
    label: 'STEP ADDRESS',
    prompt: '递增器保存 1234 后启用 +1，并让 HL 在时钟沿接收，结果是什么？',
    diagram: '1234 → STEP CLOCK → +1 ENABLE → HL CLOCK',
    choices: ['1234', '1235', '1334'],
    answer: 1,
    reason: '递增器只加一个 16 位单位，所以低字节从 34 变为 35。',
  },
  {
    label: 'BUS SAFETY',
    prompt: 'SOURCE A 和 SOURCE B 同时驱动数据总线时，机器应怎样处理？',
    diagram: 'A ENABLE=1 + B ENABLE=1 → CONTENTION',
    choices: ['随机选一个来源写入', '把两者相加', '显示冲突并阻止时钟写入'],
    answer: 2,
    reason: '多个主动输出不能共享同一时刻；冲突值不可信，必须阻止寄存器保存。',
  },
]

const taskIndex = ref(0)
const selectedAnswer = ref<number | null>(null)
const correct = ref(false)
const complete = ref(false)
const task = computed(() => tasks[taskIndex.value]!)

function choose(index: number) {
  selectedAnswer.value = index
  correct.value = index === task.value.answer
}

function next() {
  if (!correct.value) return
  if (taskIndex.value === tasks.length - 1) {
    complete.value = true
    return
  }
  taskIndex.value += 1
  selectedAnswer.value = null
  correct.value = false
}

function reset() {
  taskIndex.value = 0
  selectedAnswer.value = null
  correct.value = false
  complete.value = false
}
</script>

<template>
  <div class="bus-challenge" data-testid="register-bus-challenge">
    <div class="progress-panel">
      <header><span>CHECKPOINTS</span><strong>{{ String(taskIndex + (complete ? 1 : 0)).padStart(2,'0') }} / {{ String(tasks.length).padStart(2,'0') }}</strong></header>
      <div><i v-for="(_,index) in tasks" :key="index" :class="{ done:index<taskIndex || complete, current:index===taskIndex && !complete }" /></div>
      <p>六个检查点对应本章六个操作，不随机出题，也不扣分。</p>
    </div>

    <section v-if="!complete" class="task-card">
      <header><span>{{ task.label }}</span><strong>CHECKPOINT {{ taskIndex + 1 }}</strong></header>
      <h4>{{ task.prompt }}</h4>
      <div class="task-diagram">{{ task.diagram }}</div>
      <div class="choice-grid">
        <button
          v-for="(choice,index) in task.choices"
          :key="choice"
          type="button"
          :class="{ selected:selectedAnswer===index, correct:selectedAnswer===index && correct, wrong:selectedAnswer===index && !correct }"
          :aria-pressed="selectedAnswer===index"
          :data-testid="`bus-challenge-choice-${index}`"
          @click="choose(index)"
        ><span>{{ String.fromCharCode(65 + index) }}</span><strong>{{ choice }}</strong></button>
      </div>
      <div v-if="selectedAnswer!==null" class="feedback" :class="{ success:correct }" aria-live="polite"><span>{{ correct ? 'PASS' : 'TRY AGAIN' }}</span><strong>{{ correct ? task.reason : '控制信号还没有形成正确的数据路径；再对照上方实验试一次。' }}</strong></div>
      <button v-if="correct" type="button" class="next-button" data-testid="bus-challenge-next" @click="next">{{ taskIndex === tasks.length-1 ? '完成本章验收' : 'NEXT CHECKPOINT →' }}</button>
    </section>

    <section v-else class="completion" aria-live="polite">
      <span>SYSTEM CHECK PASSED</span>
      <strong>寄存器保存字节，三态缓冲器决定谁能说话，总线负责传送，一个时钟沿决定谁把数据记住。</strong>
      <div><b>1 SOURCE</b><i>→</i><b>8-BIT BUS</b><i>→</i><b>1 DESTINATION</b><i>→</i><b>CLOCK ↑</b></div>
      <button type="button" data-testid="bus-challenge-reset" @click="reset">重新验收</button>
    </section>
  </div>
</template>

<style scoped>
.bus-challenge{display:grid;grid-template-columns:minmax(210px,.55fr) 1.45fr;gap:12px}.progress-panel,.task-card,.completion{border:1px solid #3a473e;background:#0b100d}.progress-panel{align-self:start;padding:15px}.progress-panel header,.task-card>header{display:flex;align-items:center;justify-content:space-between;gap:10px}.progress-panel span,.task-card>header span,.feedback span,.completion>span{color:#65736a;font:700 8px/1 var(--font-mono);letter-spacing:.12em}.progress-panel header strong{color:#d7a349;font:900 15px/1 var(--font-mono)}.progress-panel>div{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-top:15px}.progress-panel i{height:8px;border:1px solid #3b483f;background:#111711}.progress-panel i.current{border-color:#d6a147;background:#6e5630}.progress-panel i.done{border-color:#769271;background:#759272}.progress-panel p{margin-top:14px;color:#68756c;font:600 9px/1.55 var(--font-cn)}.task-card{padding:17px}.task-card>header strong{color:#8b998e;font:800 8px/1 var(--font-mono)}.task-card h4{margin-top:15px;color:#d5cfb7;font:700 15px/1.5 var(--font-cn)}.task-diagram{margin-top:12px;padding:14px;color:#dba54d;border:1px solid #5d4b31;background:#141109;font:800 11px/1.4 var(--font-mono);text-align:center}.choice-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:13px}.choice-grid button{min-height:84px;display:grid;grid-template-columns:26px 1fr;align-items:center;gap:8px;padding:10px;color:#79867d;border:1px solid #39463d;background:#0d130e;text-align:left}.choice-grid button>span{display:grid;place-items:center;width:26px;height:26px;border:1px solid #46534a;font:800 9px/1 var(--font-mono)}.choice-grid button strong{font:700 9px/1.5 var(--font-cn)}.choice-grid button.selected{border-color:#8d7041}.choice-grid button.correct{color:#bcd4b6;border-color:#718e6c;background:#101a11}.choice-grid button.wrong{color:#d69a8a;border-color:#8d5143;background:#180e0c}.feedback{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:11px;margin-top:11px;padding:11px;color:#c89384;border:1px solid #77463b;background:#160d0b}.feedback strong{font:600 9px/1.5 var(--font-cn)}.feedback.success{color:#a9c3a4;border-color:#60785d;background:#0e160f}.next-button{width:100%;margin-top:10px;padding:12px;color:#241708;border:1px solid #d8a44b;background:#c8903b;font:800 9px/1 var(--font-mono)}.completion{display:grid;place-items:center;align-content:center;gap:17px;min-height:330px;padding:24px;text-align:center}.completion>strong{max-width:720px;color:#d5ceb5;font:700 16px/1.65 var(--font-cn)}.completion>div{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px}.completion b{padding:8px 10px;color:#b8cdb2;border:1px solid #627a60;font:800 8px/1 var(--font-mono)}.completion i{color:#d6a147;font-style:normal}.completion button{padding:10px 18px;color:#d4a34f;border:1px dashed #7e6338;background:transparent;font:800 8px/1 var(--font-mono)}@media(max-width:760px){.bus-challenge{grid-template-columns:1fr}.choice-grid{grid-template-columns:1fr}.choice-grid button{min-height:64px}}
</style>
