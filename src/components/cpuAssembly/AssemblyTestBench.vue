<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  CPU_CONNECTIONS,
  connectCpuPorts,
  connectionConfig,
  disconnectCpuConnection,
  requiredConnectionsForTrace,
  stepAssembledCpu,
  validateAssemblyStage,
  type CpuAssemblyState,
  type CpuConnectionConfig,
} from '../../lib/cpuAssembly'
import { createCpu, formatHexByte, formatHexWord, type CpuState, type CpuTrace } from '../../lib/cpu'

type TestSpeed = 'slow' | 'standard' | 'fast'
const speedMs: Record<TestSpeed,number> = { slow:800, standard:440, fast:180 }

const props = defineProps<{ assembly: CpuAssemblyState }>()
const emit = defineEmits<{ update: [state: CpuAssemblyState]; complete: [] }>()

const cpu = ref(createCpu())
const traces = ref<CpuTrace[]>([])
const currentTrace = ref<CpuTrace | null>(null)
const running = ref(false)
const speed = ref<TestSpeed>('standard')
const status = ref('机箱已经通电。先逐级运行诊断，再让这台亲手接线的 CPU 执行完整程序。')
const passedTests = ref<string[]>([])
const showConnections = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

const resultWord = computed(() => cpu.value.memory[0x11]! * 256 + cpu.value.memory[0x10]!)
const activeConnectionIds = computed(() => currentTrace.value ? requiredConnectionsForTrace(currentTrace.value) : [])
const missingConnections = computed(() => CPU_CONNECTIONS.filter((item) => !props.assembly.connections.includes(item.id)))
const fullyWired = computed(() => validateAssemblyStage(props.assembly,'test').complete)

function stop() {
  if (timer) clearInterval(timer)
  timer = undefined
  running.value = false
}

function markPassed(name: string) {
  if (!passedTests.value.includes(name)) passedTests.value = [...passedTests.value,name]
}

function assembledStep(state: CpuState) {
  return stepAssembledCpu(props.assembly,state)
}

function runAddressTest() {
  const missing = CPU_CONNECTIONS.filter((item) => item.kind==='address' && !props.assembly.connections.includes(item.id))
  if (missing.length) {
    status.value = `ADDRESS TEST FAIL：信号走到 ${missing[0]!.label} 时中断。`
    return
  }
  markPassed('address')
  status.value = 'ADDRESS TEST PASS：PC 可送出 0000，递增器可送回 0001，HL 可指定 0010。'
}

function runFetchTest() {
  const state = createCpu([0xc6,0xc4,0x76])
  const result = assembledStep(state)
  currentTrace.value = result.trace
  if (!result.success) {
    status.value = `FETCH TEST FAIL：${result.error}`
    return
  }
  markPassed('fetch')
  status.value = result.cpuState.instructionRegister===0xc6
    ? 'FETCH TEST PASS：PC → RAM → DATA BUS → IR，C6 已进入指令锁存器。'
    : 'FETCH TEST FAIL：IR 没有得到 C6。'
}

function runAdiTest() {
  let state = createCpu([0x3e,0x88,0xc6,0xc4,0x76])
  let latest: CpuTrace | null = null
  for (let step=0; step<30 && !['halted','fault'].includes(state.phase); step+=1) {
    const result = assembledStep(state)
    latest = result.trace
    if (!result.success) {
      currentTrace.value = latest
      status.value = `ADI TEST FAIL：${result.error}`
      return
    }
    state = result.cpuState
  }
  currentTrace.value = latest
  if (state.registers.A===0x4c && state.flags.carry===1) {
    markPassed('adi')
    status.value = 'ADI TEST PASS：88 + C4 = 14C，ACC 保存 4C，Carry 灯为 1。'
  } else status.value = 'ADI TEST FAIL：运算结果没有正确写回。'
}

function step() {
  if (['halted','fault'].includes(cpu.value.phase)) { stop(); return }
  const result = assembledStep(cpu.value)
  currentTrace.value = result.trace
  if (!result.success) {
    stop()
    status.value = result.error ?? '线路诊断失败。'
    return
  }
  cpu.value = result.cpuState
  if (result.trace) traces.value = [...traces.value,result.trace].slice(-16)
  status.value = result.trace?.explanation ?? '微操作完成。'
  if (cpu.value.phase==='fault') {
    stop(); status.value = `CPU FAULT：${result.trace?.explanation}`
  }
  if (cpu.value.phase==='halted') {
    stop()
    const passed = cpu.value.memory[0x10]===0x4c && cpu.value.memory[0x11]===0x1d && resultWord.value===7500
    if (passed) {
      markPassed('full')
      status.value = 'FULL PROGRAM PASS：CPU 运行到 HLT，0010=4C、0011=1D，最终结果是 7500。'
      emit('complete')
    } else status.value = 'CPU 已停机，但结果内存没有得到 1D4C。'
  }
}

function toggleRun() {
  if (running.value) { stop(); return }
  if (['halted','fault'].includes(cpu.value.phase)) replay()
  running.value = true
  timer = setInterval(step,speedMs[speed.value])
}

function setSpeed(next: TestSpeed) {
  speed.value=next
  if (running.value) { stop(); toggleRun() }
}

function replay() {
  stop(); cpu.value=createCpu(); traces.value=[]; currentTrace.value=null
  status.value='默认 5000 + 2500 程序已重新装入，线路保持不变。'
}

function toggleConnection(connection: CpuConnectionConfig) {
  stop()
  if (props.assembly.connections.includes(connection.id)) {
    emit('update',disconnectCpuConnection(props.assembly,connection.id))
    status.value=`检修：${connection.label} 已断开。下一次需要它的微操作将停在原地。`
  } else {
    const result=connectCpuPorts(props.assembly,connection.source,connection.target)
    if (result.success) emit('update',result.state)
    status.value=result.success ? `检修：${connection.label} 已接回。` : result.error ?? '无法接回。'
  }
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="test-bench" data-testid="assembly-test-bench">
    <header class="power-header"><div><span>POWER-ON SELF TEST</span><strong>组装结果直接约束第十三章 CPU 状态机</strong></div><div><b :class="{good:fullyWired}">{{ fullyWired ? '25 / 25 WIRES' : `${25-missingConnections.length} / 25 WIRES` }}</b><b :class="{good:cpu.phase==='halted',bad:cpu.phase==='fault'}">{{ running?'RUNNING':cpu.phase.toUpperCase() }}</b></div></header>

    <section class="diagnostics" aria-label="四级通电诊断">
      <button type="button" :class="{passed:passedTests.includes('address')}" data-testid="test-address" @click="runAddressTest"><span>01</span><strong>ADDRESS TEST</strong><small>PC · +1 · RAM 地址路径</small><b>{{ passedTests.includes('address')?'PASS':'RUN' }}</b></button>
      <button type="button" :class="{passed:passedTests.includes('fetch')}" data-testid="test-fetch" @click="runFetchTest"><span>02</span><strong>FETCH TEST</strong><small>PC → RAM → BUS → IR</small><b>{{ passedTests.includes('fetch')?'PASS':'RUN' }}</b></button>
      <button type="button" :class="{passed:passedTests.includes('adi')}" data-testid="test-adi" @click="runAdiTest"><span>03</span><strong>ADI TEST</strong><small>88 + C4 → 4C / CY=1</small><b>{{ passedTests.includes('adi')?'PASS':'RUN' }}</b></button>
      <button type="button" :class="{passed:passedTests.includes('full')}" @click="toggleRun"><span>04</span><strong>FULL PROGRAM</strong><small>5000 + 2500 → HLT</small><b>{{ passedTests.includes('full')?'PASS':'RUN' }}</b></button>
    </section>

    <div class="powered-machine">
      <section class="machine-core">
        <article :class="{active:currentTrace?.addressBus?.source==='PC'}"><span>PC</span><strong data-testid="assembled-pc">{{ formatHexWord(cpu.pc) }}</strong><small>PROGRAM COUNTER</small></article>
        <article :class="{active:currentTrace?.dataBus?.source==='RAM'}"><span>RAM</span><strong>{{ currentTrace?.addressBus ? formatHexWord(currentTrace.addressBus.value) : '----' }}</strong><small>64 KiB MEMORY</small></article>
        <article :class="{active:currentTrace?.writeTarget?.includes('INSTRUCTION')}"><span>IR</span><strong>{{ cpu.instructionRegister===null?'--':formatHexByte(cpu.instructionRegister) }}</strong><small>OPCODE LATCH</small></article>
        <article :class="{active:currentTrace?.controls.aluClock===1 || currentTrace?.controls.aluEnable===1}"><span>ALU</span><strong>{{ cpu.aluLatch===null?'--':formatHexByte(cpu.aluLatch) }}</strong><small>CY {{ cpu.flags.carry }}</small></article>
        <article :class="{active:currentTrace?.controls.accumulatorClock===1 || currentTrace?.controls.accumulatorEnable===1}"><span>ACC</span><strong data-testid="assembled-acc">{{ formatHexByte(cpu.registers.A) }}</strong><small>ACCUMULATOR</small></article>
        <article class="decoder" :class="{active:currentTrace}"><span>DEC</span><strong>{{ currentTrace?.action ?? 'READY' }}</strong><small>{{ activeConnectionIds.length }} ACTIVE HARNESSES</small></article>
      </section>

      <section class="live-buses">
        <div class="address"><span>16-BIT ADDRESS BUS</span><strong>{{ currentTrace?.addressBus ? `${currentTrace.addressBus.source} → ${formatHexWord(currentTrace.addressBus.value)}` : 'Z / FLOATING' }}</strong></div>
        <div class="data"><span>8-BIT DATA BUS</span><strong>{{ currentTrace?.dataBus ? `${currentTrace.dataBus.source} → ${formatHexByte(currentTrace.dataBus.value)}` : 'Z / FLOATING' }}</strong></div>
        <div class="control"><span>ACTIVE PHYSICAL CONNECTIONS</span><strong>{{ activeConnectionIds.map(id=>connectionConfig(id)?.label).join(' · ') || '等待 CLOCK' }}</strong></div>
      </section>

      <section class="result-panel"><span>PROGRAM RESULT</span><strong data-testid="assembled-result">{{ formatHexWord(resultWord) }}</strong><b>{{ resultWord===7500 ? '7500₁₀ · VERIFIED' : '等待写入 0010 / 0011' }}</b><div><i :class="{on:cpu.memory[0x11]===0x1d}" />1D HIGH <i :class="{on:cpu.memory[0x10]===0x4c}" />4C LOW</div></section>
    </div>

    <div class="run-controls">
      <button type="button" class="clock" data-testid="assembled-step" :disabled="running || ['halted','fault'].includes(cpu.phase)" @click="step">CLOCK ↑<small>执行一个受接线约束的微操作</small></button>
      <button type="button" data-testid="assembled-run" @click="toggleRun">{{ running?'PAUSE':'AUTO RUN' }}<small>{{ running?'在下一拍前停止':'一直运行到 HLT 或断线' }}</small></button>
      <button type="button" data-testid="assembled-replay" @click="replay">REPLAY<small>恢复程序，不改变接线</small></button>
      <div><button v-for="item in (['slow','standard','fast'] as TestSpeed[])" :key="item" type="button" :class="{active:speed===item}" :data-testid="`assembled-speed-${item}`" @click="setSpeed(item)">{{ {slow:'慢',standard:'标准',fast:'快'}[item] }}</button></div>
    </div>

    <aside class="test-status" aria-live="polite" data-testid="assembled-status"><strong>{{ missingConnections.length ? 'WIRING CHECK' : 'WHY THIS STEP' }}</strong><span>{{ status }}</span></aside>

    <section class="service-panel"><header><div><span>SERVICE PANEL</span><strong>故意断开一根线，亲眼看见 CPU 停在哪一步</strong></div><button type="button" @click="showConnections=!showConnections">{{ showConnections?'收起线路':'展开 25 条线路' }}</button></header><div v-if="showConnections" class="service-grid"><button v-for="connection in CPU_CONNECTIONS" :key="connection.id" type="button" :class="[connection.kind,{connected:assembly.connections.includes(connection.id),active:activeConnectionIds.includes(connection.id)}]" @click="toggleConnection(connection)"><b>{{ assembly.connections.includes(connection.id)?'CONNECTED':'OPEN' }}</b><span>{{ connection.label }}</span><small>{{ connection.source }} → {{ connection.target }}</small></button></div></section>

    <section class="trace-window"><header><span>MICRO-OP TRACE</span><strong>最近 {{ traces.length }} 个成功通过物理线路的步骤</strong></header><div><article v-for="trace in traces" :key="trace.clock"><b>#{{ trace.clock }}</b><strong>{{ trace.action }}</strong><span>PC {{ formatHexWord(trace.pcBefore) }}→{{ formatHexWord(trace.pcAfter) }}</span><small>{{ trace.addressBus?.source ?? '—' }} / {{ trace.dataBus?.source ?? '—' }} / {{ trace.writeTarget ?? '—' }}</small></article><p v-if="!traces.length">还没有成功执行的微操作。</p></div></section>
  </div>
</template>

<style scoped>
.test-bench{border:1px solid #344139;background:#080d0a}.power-header{min-height:60px;display:flex;align-items:center;justify-content:space-between;gap:15px;padding:12px 14px;border-bottom:1px solid #344139;background:#101611}.power-header>div:first-child{display:grid;gap:7px}.power-header span,.result-panel span,.live-buses span,.service-panel span,.trace-window span{color:#657269;font:800 7px/1 var(--font-mono);letter-spacing:.12em}.power-header strong{color:#b8bcac;font:700 9px/1.2 var(--font-cn)}.power-header>div:last-child{display:flex;gap:6px}.power-header b{padding:8px;color:#d39a43;border:1px solid #755832;font:800 7px/1 var(--font-mono)}.power-header b.good{color:#9fbe99;border-color:#5e7759}.power-header b.bad{color:#e09b88;border-color:#865044}.diagnostics{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;padding:12px}.diagnostics button{min-height:78px;display:grid;grid-template-columns:auto 1fr auto;gap:6px 9px;align-items:center;padding:10px;color:#6d7a71;border:1px solid #354139;background:#0c120e;text-align:left}.diagnostics span{grid-row:1/3;color:#4f5b53;font:900 15px/1 var(--font-mono)}.diagnostics strong{color:#b1b5a7;font:800 8px/1 var(--font-mono)}.diagnostics small{font:600 7px/1.3 var(--font-cn)}.diagnostics b{grid-row:1/3;grid-column:3;padding:6px;color:#d39a43;border:1px solid #755832;font:800 6px/1 var(--font-mono)}.diagnostics button.passed{border-color:#5a7256;background:#101810}.diagnostics button.passed b{color:#a5c59e;border-color:#657f60}.powered-machine{display:grid;grid-template-columns:1.4fr .9fr .6fr;gap:10px;padding:0 12px 12px}.machine-core{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.machine-core article{min-height:88px;display:grid;place-items:center;align-content:center;gap:7px;color:#68766c;border:1px solid #354139;background:#0e140f;text-align:center}.machine-core span{color:#657269;font:900 7px/1 var(--font-mono)}.machine-core strong{color:#c8c6b2;font:900 12px/1.2 var(--font-mono)}.machine-core small{font:700 6px/1.2 var(--font-mono)}.machine-core article.active{color:#d5a149;border-color:#916c38;background:#18150d;box-shadow:inset 0 3px #d09a42}.machine-core article.decoder strong{font-size:8px}.live-buses{display:grid;gap:7px}.live-buses>div{display:grid;align-content:center;gap:8px;padding:10px;border:1px solid #354139;background:#0b100d}.live-buses strong{overflow-wrap:anywhere;color:#aeb6a8;font:700 7px/1.5 var(--font-mono)}.live-buses .address{border-left:3px solid #6f9b75}.live-buses .data{border-left:3px solid #cf953f}.live-buses .control{border-left:3px solid #8e6992}.result-panel{display:grid;place-items:center;align-content:center;gap:10px;padding:12px;border:1px solid #4b614a;background:#101810;text-align:center}.result-panel>strong{color:#b4d0ad;font:900 28px/1 var(--font-mono)}.result-panel>b{color:#799473;font:800 7px/1.3 var(--font-mono)}.result-panel>div{display:flex;align-items:center;gap:5px;color:#71846e;font:700 6px/1 var(--font-mono)}.result-panel i{width:8px;height:8px;border:1px solid #52644f;background:#0a0f0b}.result-panel i.on{background:#8eb287;box-shadow:0 0 8px #7fa378}.run-controls{display:grid;grid-template-columns:1.2fr 1fr 1fr .8fr;gap:7px;padding:0 12px 12px}.run-controls>button{min-height:62px;display:grid;align-content:center;gap:7px;padding:10px;color:#7c897f;border:1px solid #3a473e;background:#0d130e;text-align:left;font:800 8px/1 var(--font-mono)}.run-controls button.clock{color:#211608;border-color:#d5a249;background:#c38d3a}.run-controls small{font:600 7px/1.2 var(--font-cn)}.run-controls>div{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.run-controls>div button{color:#66736a;border:1px solid #354139;background:#0d130e;font:700 7px/1 var(--font-cn)}.run-controls>div button.active{color:#211608;border-color:#d5a249;background:#c38d3a}.run-controls button:disabled{color:#566159;border-color:#303a33;background:#101511}.test-status{display:flex;gap:11px;margin:0 12px 12px;padding:11px;color:#849188;border-left:3px solid #789271;background:#101510;font:600 9px/1.5 var(--font-cn)}.test-status strong{color:#a7c3a0;font:800 7px/1 var(--font-mono)}.service-panel,.trace-window{margin:0 12px 12px;border:1px solid #344139;background:#0b100d}.service-panel>header,.trace-window>header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px;border-bottom:1px solid #303b33}.service-panel header>div{display:grid;gap:6px}.service-panel header strong,.trace-window header strong{color:#aeb4a6;font:700 8px/1.3 var(--font-cn)}.service-panel header button{padding:8px;color:#8d998f;border:1px solid #3a473e;background:#0d130e;font:700 7px/1 var(--font-cn)}.service-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:9px}.service-grid button{display:grid;gap:5px;padding:8px;color:#69756d;border:1px solid #39463e;background:#0d120f;text-align:left}.service-grid b{color:#c17c67;font:800 6px/1 var(--font-mono)}.service-grid span{color:#929c92;font:700 8px/1.2 var(--font-cn)}.service-grid small{overflow-wrap:anywhere;font:600 6px/1.25 var(--font-mono)}.service-grid button.connected.address{border-left:3px solid #6f9b75}.service-grid button.connected.data{border-left:3px solid #cf953f}.service-grid button.connected.control{border-left:3px solid #8e6992}.service-grid button.connected b{color:#8eac88}.service-grid button.active{outline:2px solid #d6a047;outline-offset:1px}.trace-window>div{max-height:260px;overflow:auto}.trace-window article{display:grid;grid-template-columns:42px 1fr 1fr 1.5fr;gap:9px;align-items:center;min-width:680px;padding:9px;border-bottom:1px solid #2f3a32}.trace-window article>*{font:700 7px/1.3 var(--font-mono)}.trace-window article>b{color:#6e7b72}.trace-window article>strong{color:#d2a049}.trace-window article>small{color:#79867c}.trace-window p{padding:11px;color:#657168;font:600 8px/1.3 var(--font-cn)}@media(max-width:1050px){.diagnostics{grid-template-columns:repeat(2,1fr)}.powered-machine{grid-template-columns:1fr 1fr}.result-panel{grid-column:1/-1;min-height:140px}.service-grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:720px){.power-header{align-items:flex-start;flex-direction:column}.diagnostics,.powered-machine,.run-controls{grid-template-columns:1fr}.machine-core{grid-template-columns:repeat(2,1fr)}.result-panel{grid-column:auto}.service-grid{grid-template-columns:1fr}.service-panel>header,.trace-window>header{align-items:flex-start;flex-direction:column}.test-status{display:grid}}@media(prefers-reduced-motion:reduce){.result-panel i.on{box-shadow:none}}
</style>
