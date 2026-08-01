<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  advanceAssemblyStage,
  createCpuAssembly,
  type CpuAssemblyState,
  type AssemblyStage,
  type ConnectionKind,
} from '../../lib/cpuAssembly'
import AssemblyTestBench from './AssemblyTestBench.vue'
import CourseCompletion from './CourseCompletion.vue'
import ModulePlacementWorkbench from './ModulePlacementWorkbench.vue'
import WiringWorkbench from './WiringWorkbench.vue'

const assembly = ref<CpuAssemblyState>(createCpuAssembly())
const labStatus = ref('最终组装开始：先让十个熟悉的盒子回到它们在机箱中的固定位置。')
const testKey = ref(0)

const stageOrder: AssemblyStage[] = ['placement','address','data','control','test','complete']
const stageLabels: Record<AssemblyStage,{ index:string; label:string; detail:string }> = {
  placement:{ index:'01',label:'部件入箱',detail:'10 MODULES' },
  address:{ index:'02',label:'地址线路',detail:'6 WIRES' },
  data:{ index:'03',label:'数据线路',detail:'9 WIRES' },
  control:{ index:'04',label:'控制线束',detail:'10 HARNESSES' },
  test:{ index:'05',label:'通电测试',detail:'REAL CPU' },
  complete:{ index:'06',label:'完成验收',detail:'7500 / HLT' },
}
const currentIndex = computed(() => stageOrder.indexOf(assembly.value.stage))
const wiringKind = computed<ConnectionKind | null>(() => ['address','data','control'].includes(assembly.value.stage) ? assembly.value.stage as ConnectionKind : null)

function updateAssembly(state: CpuAssemblyState) {
  assembly.value = state
}

function continueStage() {
  const result = advanceAssemblyStage(assembly.value)
  if (!result.success) {
    labStatus.value = result.error ?? '本阶段还没有完成。'
    return
  }
  assembly.value = result.state
  const copy: Record<AssemblyStage,string> = {
    placement:'开始放置部件。',
    address:'部件已锁定。现在只显示绿色地址端口。',
    data:'地址诊断通过。现在连接琥珀色数据端口。',
    control:'数据诊断通过。最后连接紫色控制线束。',
    test:'全部 25 条线路已经接通，可以进行通电测试。',
    complete:'CPU 完整运行并通过验收。',
  }
  labStatus.value = copy[assembly.value.stage]
}

function finish() {
  assembly.value = { ...assembly.value, stage:'complete' }
  labStatus.value = '最终验收通过：这台由你组装的 CPU 已运行到 HLT，并算出十进制 7500。'
}

function rerun() {
  assembly.value = { ...assembly.value, stage:'test' }
  testKey.value += 1
  labStatus.value = '接线保持完整，CPU 已换回默认程序，可以重新通电运行。'
}

function disassemble() {
  assembly.value = createCpuAssembly()
  testKey.value += 1
  labStatus.value = '机箱与线路已经清空，回到第一个部件。'
}
</script>

<template>
  <section class="assembly-lab" aria-labelledby="assembly-lab-title">
    <header class="lab-bar"><div class="lab-title"><span class="lab-led" :class="{complete:assembly.stage==='complete'}" aria-hidden="true" /><h2 id="assembly-lab-title">FINAL ASSEMBLY / PHYSICAL WIRES GATE EVERY MICRO-OP</h2></div><div class="lab-status"><span>MODULES</span><strong>10</strong><span>CONNECTIONS</span><strong>25</strong><span>PROGRAM</span><strong>7500</strong></div></header>

    <nav class="stage-track" aria-label="CPU 组装进度">
      <div v-for="(stage,index) in stageOrder" :key="stage" :class="{current:assembly.stage===stage,done:index<currentIndex}"><b>{{ index<currentIndex?'✓':stageLabels[stage].index }}</b><span>{{ stageLabels[stage].label }}</span><small>{{ stageLabels[stage].detail }}</small></div>
    </nav>

    <aside class="lab-announcer" aria-live="polite"><strong>{{ assembly.stage.toUpperCase() }}</strong><span>{{ labStatus }}</span></aside>

    <section v-if="assembly.stage==='placement'" class="assembly-section"><header><div><span>STAGE 01 · PLACEMENT</span><h3>把十个熟悉的盒子装回固定机箱</h3></div><p>自由摆放会让线路难以阅读，所以插槽位置已经固定。放错时部件会回到箱中，并告诉你它应该靠近谁。</p></header><ModulePlacementWorkbench :assembly="assembly" @update="updateAssembly" @continue="continueStage" /></section>

    <section v-else-if="wiringKind" class="assembly-section"><header><div><span>STAGE {{ wiringKind==='address'?'02':wiringKind==='data'?'03':'04' }} · {{ wiringKind.toUpperCase() }} WIRING</span><h3>{{ wiringKind==='address'?'地址回答“去哪里”':wiringKind==='data'?'数据回答“传什么”':'控制信号回答“这一拍谁行动”' }}</h3></div><p>{{ wiringKind==='address'?'六条绿色线路让 PC、递增器、HL 和 RAM 共享 16 位地址。':wiringKind==='data'?'九条琥珀线路让 RAM、锁存器、ALU 与寄存器共享一个字节。':'十组紫色线束把总时钟展开为每个盒子需要的 ENABLE、CLOCK、WRITE 与 HALT。' }}</p></header><WiringWorkbench :assembly="assembly" :kind="wiringKind" @update="updateAssembly" @continue="continueStage" /></section>

    <section v-else-if="assembly.stage==='test'" class="assembly-section test-section"><header><div><span>STAGE 05 · POWER-ON TEST</span><h3>缺线就停在原地：运行真正的 5000 + 2500 程序</h3></div><p>每次 CLOCK 都先预测本拍需要哪些物理连接；缺线时 CPU 的 PC、寄存器与内存都不会改变。检修并接回后，同一个微操作才能继续。</p></header><AssemblyTestBench :key="testKey" :assembly="assembly" @update="updateAssembly" @complete="finish" /></section>

    <section v-else class="assembly-section complete-section"><CourseCompletion @rerun="rerun" @disassemble="disassemble" /></section>
  </section>
</template>

<style scoped>
.assembly-lab{overflow:hidden;color:#aeb9ae;border:2px solid #3b493f;background:#090d0f;box-shadow:8px 8px 0 #050607}.lab-bar{min-height:54px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 18px;border-bottom:1px solid #37463c;background:#101511}.lab-title,.lab-status{display:flex;align-items:center}.lab-title{gap:10px}.lab-led{width:9px;height:9px;border:1px solid #85a07f;background:#78a26f;box-shadow:0 0 10px rgba(120,162,111,.55)}.lab-led.complete{background:#b5cfad;box-shadow:0 0 18px rgba(151,193,141,.8)}.lab-title h2,.lab-status{font:700 10px/1 var(--font-mono);letter-spacing:.12em}.lab-title h2{color:#bdc8bc}.lab-status{gap:7px;color:#5d6c62}.lab-status strong{padding:5px 7px;color:#d8a54e;border:1px solid #67512f;background:#17140d}.stage-track{display:grid;grid-template-columns:repeat(6,1fr);gap:1px;padding:12px;background:#060906}.stage-track>div{min-height:68px;display:grid;grid-template-columns:auto 1fr;align-content:center;gap:6px 8px;padding:10px;color:#505c54;border:1px solid #2f3932;background:#0c110e}.stage-track b{grid-row:1/3;display:grid;place-items:center;width:27px;height:27px;color:#5d6a61;border:1px solid #354139;font:800 7px/1 var(--font-mono)}.stage-track span{color:#707d73;font:700 8px/1.2 var(--font-cn)}.stage-track small{font:700 6px/1 var(--font-mono)}.stage-track>div.done{border-color:#465a45}.stage-track>div.done b{color:#a1c19a;border-color:#587055}.stage-track>div.current{color:#d5a149;border-color:#896739;background:#18150d;box-shadow:inset 0 3px #c99441}.stage-track>div.current b,.stage-track>div.current span{color:#e0b25e}.lab-announcer{display:flex;gap:10px;padding:11px 18px;color:#7f8c82;border-top:1px solid #344139;border-bottom:1px solid #344139;background:#0e140f;font:600 9px/1.5 var(--font-cn)}.lab-announcer strong{color:#9bae98;font:800 7px/1 var(--font-mono)}.assembly-section{padding:30px 24px;background:#090d0b}.assembly-section>header{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:22px}.assembly-section>header div>span{color:#657368;font:700 9px/1 var(--font-mono);letter-spacing:.14em}.assembly-section>header h3{margin-top:8px;color:#d7d0b9;font:700 19px/1.25 var(--font-cn);letter-spacing:.05em}.assembly-section>header p{max-width:560px;color:#6c786e;font:400 11px/1.65 var(--font-cn);text-align:right}.complete-section{padding:24px;background:#090e0a}@media(max-width:980px){.stage-track{grid-template-columns:repeat(3,1fr)}}@media(max-width:720px){.lab-bar,.assembly-section>header{align-items:flex-start;flex-direction:column}.lab-bar{padding:13px 14px}.lab-status{display:none}.stage-track{grid-template-columns:repeat(2,1fr)}.assembly-section{padding:25px 13px}.assembly-section>header p{text-align:left}.lab-announcer{display:grid;padding:11px 14px}.complete-section{padding:12px}}@media(prefers-reduced-motion:reduce){.lab-led{box-shadow:none}}
</style>
