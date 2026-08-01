<script setup lang="ts">
import { computed, ref } from 'vue'
import { createCpu, formatHexWord, stepCpu } from '../../lib/cpu'

interface Task {
  title: string
  prompt: string
  choices: string[]
  answer: number
  reason: string
}

const tasks: Task[] = [
  { title: 'FETCH PATH', prompt: '取出操作码时，地址总线和数据总线分别由谁驱动？', choices: ['PC 驱动地址总线，RAM 驱动数据总线', 'RAM 驱动地址总线，PC 驱动数据总线', 'ALU 同时驱动两条总线'], answer: 0, reason: 'PC 指定内存位置；被选中的 RAM 字节才通过数据总线返回。' },
  { title: 'OPCODE', prompt: '指令锁存器保存 C6 后，译码器应把它解释为什么？', choices: ['STA addr16', 'ADI d8', 'HLT'], answer: 1, reason: 'C6 是 Intel 8080 的 ADI：把下一字节直接加到累加器。' },
  { title: 'ALU RESULT', prompt: 'ACC=88，执行 ADI C4 后，正确结果是什么？', choices: ['ACC=14，CY=0', 'ACC=4C，CY=0', 'ACC=4C，CY=1'], answer: 2, reason: '88+C4=14C；ACC 只能保存低八位 4C，超出的 1 进入 Carry。' },
  { title: 'PROGRAM COUNTER', prompt: '为什么每取出一个程序字节后都要让 PC 加一？', choices: ['让 PC 指向下一字节，继续顺序读取程序', '为了让 ALU 的结果加一', '为了清除指令锁存器'], answer: 0, reason: '一条指令可能占一、二或三个连续字节，PC 必须逐字节向前移动。' },
  { title: 'THREE BYTES', prompt: 'STA 0010 为什么需要三个字节？', choices: ['一个操作码、一个数据字节、一个校验字节', '一个操作码、地址低字节 10、地址高字节 00', '三个完全相同的 STA 操作码'], answer: 1, reason: '32 表示 STA，后面两字节按低位在前组合为地址 0010。' },
]

const index = ref(0)
const selected = ref<number | null>(null)
const correct = ref(false)
const finishedRun = ref(false)
const runClocks = ref(0)
const complete = ref(false)
const task = computed(() => tasks[index.value] ?? null)

function choose(choice: number) {
  if (!task.value) return
  selected.value = choice
  correct.value = choice === task.value.answer
}

function next() {
  if (!correct.value && !finishedRun.value) return
  if (index.value >= 5) {
    complete.value = true
    return
  }
  index.value += 1
  selected.value = null
  correct.value = false
}

function runProgram() {
  let machine = createCpu()
  let clocks = 0
  while (!['halted','fault'].includes(machine.phase) && clocks < 100) {
    machine = stepCpu(machine).state
    clocks += 1
  }
  runClocks.value = clocks
  finishedRun.value = machine.phase === 'halted'
    && machine.memory[0x10] === 0x4c
    && machine.memory[0x11] === 0x1d
}

function reset() {
  index.value = 0
  selected.value = null
  correct.value = false
  finishedRun.value = false
  runClocks.value = 0
  complete.value = false
}
</script>

<template>
  <div class="cpu-challenge" data-testid="cpu-challenge">
    <aside class="challenge-progress"><header><span>CPU CHECKPOINTS</span><strong>{{ complete ? 6 : index }} / 6</strong></header><div><i v-for="step in 6" :key="step" :class="{ done:step-1<index || complete, active:step-1===index && !complete }" /></div><p>前五关检查理解，最后一关让同一份 CPU 模型真正运行到 HLT。</p></aside>

    <section v-if="!complete && task" class="question-card"><header><span>{{ task.title }}</span><strong>CHECKPOINT {{ index+1 }}</strong></header><h4>{{ task.prompt }}</h4><div class="choices"><button v-for="(choice,choiceIndex) in task.choices" :key="choice" type="button" :class="{ selected:selected===choiceIndex, right:selected===choiceIndex && correct, wrong:selected===choiceIndex && !correct }" :data-testid="`cpu-challenge-choice-${choiceIndex}`" @click="choose(choiceIndex)"><b>{{ String.fromCharCode(65+choiceIndex) }}</b><strong>{{ choice }}</strong></button></div><div v-if="selected!==null" class="feedback" :class="{ success:correct }" aria-live="polite"><span>{{ correct ? 'PASS' : 'TRY AGAIN' }}</span><strong>{{ correct ? task.reason : '再查看本章对应实验；错误不会扣分。' }}</strong></div><button v-if="correct" type="button" class="next" data-testid="cpu-challenge-next" @click="next">NEXT CHECKPOINT →</button></section>

    <section v-else-if="!complete" class="run-check"><span>FINAL MACHINE TEST</span><h4>让 CPU 从 `0000` 运行到 `HLT`，并验证两个结果字节</h4><div><article><span>EXPECTED LOW</span><strong>0010 = 4C</strong></article><article><span>EXPECTED HIGH</span><strong>0011 = 1D</strong></article><article><span>EXPECTED WORD</span><strong>1D4C = 7500</strong></article></div><button type="button" data-testid="cpu-challenge-run" @click="runProgram">RUN VERIFICATION PROGRAM</button><p v-if="finishedRun" aria-live="polite">PASS · CPU 在 {{ runClocks }} 个微操作后停机，结果为 {{ formatHexWord(0x1d4c) }} / {{ 7500 }}₁₀。</p><button v-if="finishedRun" type="button" class="next" data-testid="cpu-challenge-next" @click="next">完成第十三章验收</button></section>

    <section v-else class="completion" aria-live="polite"><span>CPU CONTROL VERIFIED</span><strong>程序字节并不会自己执行：PC 找到它，IR 记住它，译码器发出控制信号，总线搬运它，寄存器在时钟沿保存结果。</strong><div><b>FETCH</b><i>→</i><b>DECODE</b><i>→</i><b>EXECUTE</b><i>→</i><b>HLT</b></div><p>下一章只剩最后一件事：亲手把这些盒子拖进机箱、连接端口，并让组装出的 CPU 算出同一个 7500。</p><button type="button" data-testid="cpu-challenge-reset" @click="reset">重新验收</button></section>
  </div>
</template>

<style scoped>
.cpu-challenge{display:grid;grid-template-columns:minmax(210px,.55fr) 1.45fr;gap:12px}.challenge-progress,.question-card,.run-check,.completion{border:1px solid #39463e;background:#0b100d}.challenge-progress{align-self:start;padding:14px}.challenge-progress header,.question-card header{display:flex;align-items:center;justify-content:space-between;gap:10px}.challenge-progress span,.question-card header span,.feedback span,.run-check>span,.run-check article span,.completion>span{color:#637168;font:800 7px/1 var(--font-mono);letter-spacing:.11em}.challenge-progress header strong{color:#d5a149;font:900 14px/1 var(--font-mono)}.challenge-progress>div{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-top:14px}.challenge-progress i{height:8px;border:1px solid #344139;background:#101611}.challenge-progress i.active{border-color:#d19a43;background:#6d552f}.challenge-progress i.done{border-color:#718d6c;background:#718d6c}.challenge-progress p{margin-top:13px;color:#68756c;font:600 9px/1.55 var(--font-cn)}.question-card,.run-check{padding:17px}.question-card header strong{color:#87948a;font:800 7px/1 var(--font-mono)}.question-card h4,.run-check h4{margin-top:15px;color:#d2cdb5;font:700 15px/1.5 var(--font-cn)}.choices{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px}.choices button{min-height:86px;display:grid;grid-template-columns:27px 1fr;align-items:center;gap:9px;padding:10px;color:#748178;border:1px solid #37443b;background:#0d130e;text-align:left}.choices b{display:grid;place-items:center;width:27px;height:27px;border:1px solid #46534a;font:800 8px/1 var(--font-mono)}.choices strong{font:700 9px/1.5 var(--font-cn)}.choices button.selected{border-color:#8b6938}.choices button.right{color:#b6cfb0;border-color:#6d8968;background:#101810}.choices button.wrong{color:#d99a88;border-color:#8e5043;background:#180e0c}.feedback{display:grid;grid-template-columns:auto 1fr;gap:11px;margin-top:10px;padding:11px;color:#d69b8a;border:1px solid #75453a;background:#160d0b}.feedback strong{font:600 9px/1.5 var(--font-cn)}.feedback.success{color:#a9c3a3;border-color:#60795d;background:#101810}.next{width:100%;margin-top:9px;padding:12px;color:#211608;border:1px solid #d7a249;background:#c68e3a;font:800 8px/1 var(--font-mono)}.run-check>div{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:15px}.run-check article{display:grid;place-items:center;gap:9px;padding:13px;border:1px solid #3b483f;background:#0d130e}.run-check article strong{color:#b4cdae;font:900 12px/1 var(--font-mono)}.run-check>button:not(.next){width:100%;margin-top:12px;padding:14px;color:#211608;border:1px solid #d6a149;background:#c68e3a;font:900 9px/1 var(--font-mono)}.run-check>p{margin-top:10px;padding:11px;color:#b2ccac;border-left:3px solid #718f6c;background:#101810;font:700 9px/1.5 var(--font-cn)}.completion{display:grid;place-items:center;align-content:center;gap:17px;min-height:340px;padding:24px;text-align:center}.completion>strong{max-width:760px;color:#d2ccb4;font:700 15px/1.7 var(--font-cn)}.completion>div{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px}.completion b{padding:8px 10px;color:#b7cdb1;border:1px solid #586e55;font:800 8px/1 var(--font-mono)}.completion i{color:#d5a149;font-style:normal}.completion p{max-width:720px;color:#728078;font:600 9px/1.6 var(--font-cn)}.completion button{padding:10px 18px;color:#d3a14a;border:1px dashed #7c6037;background:transparent;font:800 8px/1 var(--font-mono)}@media(max-width:760px){.cpu-challenge{grid-template-columns:1fr}.choices,.run-check>div{grid-template-columns:1fr}}
</style>
