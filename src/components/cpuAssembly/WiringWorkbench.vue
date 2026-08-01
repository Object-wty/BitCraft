<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  CPU_CONNECTIONS,
  CPU_MODULES,
  connectCpuPorts,
  disconnectCpuConnection,
  resetConnectionsByKind,
  validateAssemblyStage,
  type ConnectionKind,
  type CpuAssemblyState,
  type CpuModuleId,
  type CpuPortId,
} from '../../lib/cpuAssembly'

const props = defineProps<{ assembly: CpuAssemblyState; kind: ConnectionKind }>()
const emit = defineEmits<{ update: [state: CpuAssemblyState]; continue: [] }>()

const selectedSource = ref<CpuPortId | null>(null)
const hintedConnection = ref<string | null>(null)
const status = ref('先选择一个输出端，再选择一个输入端。导线只会在正确端口之间吸附。')
const board = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
let observer: ResizeObserver | undefined

const stageConnections = computed(() => CPU_CONNECTIONS.filter((connection) => connection.kind === props.kind))
const connectedIds = computed(() => stageConnections.value.filter((connection) => props.assembly.connections.includes(connection.id)).map((connection) => connection.id))
const complete = computed(() => connectedIds.value.length === stageConnections.value.length)
const ports = computed(() => {
  const set = new Set<string>()
  stageConnections.value.forEach((connection) => { set.add(connection.source); set.add(connection.target) })
  return [...set]
})
const modulesWithPorts = computed(() => CPU_MODULES.map((module) => ({
  ...module,
  ports: ports.value.filter((port) => ownerForPort(port) === module.id),
})).filter((module) => module.ports.length))

function ownerForPort(port: string): CpuModuleId {
  const owner = port.split('.')[0]!
  const map: Record<string,CpuModuleId> = {
    RAM:'ram', PC:'pc', INCREMENTER:'incrementer', LATCHES:'latches', DECODER:'decoder',
    REGISTER_ARRAY:'register-array', ALU:'alu', CLOCK:'clock', DATA_BUS:'data-bus', ADDRESS_BUS:'address-bus',
  }
  return map[owner]!
}

function isSource(port: string) { return stageConnections.value.some((connection) => connection.source === port) }
function shortPort(port: string) { return port.split('.')[1]?.replaceAll('_',' ') ?? port }
function connectedPort(port: string) { return stageConnections.value.some((connection) => props.assembly.connections.includes(connection.id) && (connection.source === port || connection.target === port)) }
function isHintedPort(port: string) {
  const connection = stageConnections.value.find((item) => item.id === hintedConnection.value)
  return connection?.source === port || connection?.target === port
}

function usePort(port: CpuPortId) {
  hintedConnection.value = null
  if (isSource(port)) {
    selectedSource.value = port
    status.value = `已选择输出 ${port}。现在选择它应该到达的输入端。`
    return
  }
  if (!selectedSource.value) {
    status.value = '这是输入端。请先选择一个标有 OUT / DRIVER / READ 的源端口。'
    return
  }
  const result = connectCpuPorts(props.assembly, selectedSource.value, port)
  status.value = result.success
    ? `${selectedSource.value} → ${port} 已连接。`
    : result.error ?? '连接失败。'
  if (result.success) emit('update', result.state)
  selectedSource.value = null
}

function onDrop(event: DragEvent, target: CpuPortId) {
  const source = event.dataTransfer?.getData('text/plain')
  if (!source) return
  selectedSource.value = source
  usePort(target)
}

function onDragStart(event: DragEvent, source: CpuPortId) {
  event.dataTransfer?.setData('text/plain', source)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'link'
  selectedSource.value = source
}

function undo() {
  const id = [...props.assembly.connections].reverse().find((connectionId) => stageConnections.value.some((item) => item.id === connectionId))
  if (!id) {
    status.value = '本阶段还没有可以撤销的导线。'
    return
  }
  emit('update', disconnectCpuConnection(props.assembly, id))
  status.value = `已撤销 ${CPU_CONNECTIONS.find((item) => item.id === id)?.label}。`
}

function reset() {
  emit('update', resetConnectionsByKind(props.assembly, props.kind))
  selectedSource.value = null
  status.value = '当前颜色的线路已全部移除。'
}

function hint() {
  const connection = stageConnections.value.find((item) => !props.assembly.connections.includes(item.id))
  if (!connection) {
    status.value = '本阶段全部线路已接通。'
    return
  }
  hintedConnection.value = connection.id
  selectedSource.value = connection.source
  status.value = `提示：先选 ${connection.source}，再选 ${connection.target}。${connection.detail}`
}

function diagnose() {
  const validation = validateAssemblyStage(props.assembly, props.kind)
  if (!validation.complete) {
    const missing = CPU_CONNECTIONS.find((item) => item.id === validation.missingConnections[0])
    hintedConnection.value = missing?.id ?? null
    status.value = `诊断未通过：${missing?.label ?? validation.message} 仍然断开。`
    return
  }
  status.value = props.kind === 'address'
    ? 'ADDRESS TEST PASS：PC→0000、递增器→0001、HL→0010 的三条地址路径都完整。'
    : props.kind === 'data'
      ? 'DATA TEST PASS：C6 能进 IR、C4 能进 ALU、4C 能回 ACC，ACC 也能写入 RAM。'
      : 'CONTROL TEST PASS：时钟脉冲能被译码为十组控制线束。'
  emit('continue')
}

function drawWires() {
  if (!board.value || !canvas.value || typeof navigator !== 'undefined' && navigator.userAgent.includes('jsdom')) return
  const rect = board.value.getBoundingClientRect()
  const ratio = window.devicePixelRatio || 1
  canvas.value.width = Math.max(1, Math.round(rect.width * ratio))
  canvas.value.height = Math.max(1, Math.round(rect.height * ratio))
  canvas.value.style.width = `${rect.width}px`
  canvas.value.style.height = `${rect.height}px`
  const context = canvas.value.getContext('2d')
  if (!context) return
  context.setTransform(ratio,0,0,ratio,0,0)
  context.clearRect(0,0,rect.width,rect.height)
  const color = props.kind === 'address' ? '#78a57c' : props.kind === 'data' ? '#d39a43' : '#9b72a0'
  for (const connection of stageConnections.value.filter((item) => props.assembly.connections.includes(item.id))) {
    const source = board.value.querySelector<HTMLElement>(`[data-port="${connection.source}"]`)
    const target = board.value.querySelector<HTMLElement>(`[data-port="${connection.target}"]`)
    if (!source || !target) continue
    const a = source.getBoundingClientRect(); const b = target.getBoundingClientRect()
    const x1 = a.left + a.width/2 - rect.left; const y1 = a.top + a.height/2 - rect.top
    const x2 = b.left + b.width/2 - rect.left; const y2 = b.top + b.height/2 - rect.top
    const mid = Math.round((x1+x2)/2)
    context.beginPath(); context.moveTo(x1,y1); context.lineTo(mid,y1); context.lineTo(mid,y2); context.lineTo(x2,y2)
    context.strokeStyle=color; context.lineWidth=3; context.stroke()
    context.fillStyle=color
    context.fillRect(x1-3,y1-3,6,6); context.fillRect(x2-3,y2-3,6,6)
  }
}

watch(() => [props.assembly.connections.join(','), props.kind], async () => { await nextTick(); drawWires() })
onMounted(() => {
  if (typeof ResizeObserver !== 'undefined' && board.value) {
    observer = new ResizeObserver(drawWires); observer.observe(board.value)
  }
  drawWires()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="wiring-workbench" :class="kind" :data-testid="`wiring-${kind}`">
    <header class="wire-header"><div><span>{{ kind.toUpperCase() }} WIRING HARNESS</span><strong>{{ kind==='address' ? '绿色 · 16 位地址路径' : kind==='data' ? '琥珀色 · 8 位数据路径' : '紫色 · 成组控制信号' }}</strong></div><b>{{ connectedIds.length }} / {{ stageConnections.length }} CONNECTED</b></header>

    <div ref="board" class="wire-board">
      <canvas ref="canvas" aria-hidden="true" />
      <article v-for="module in modulesWithPorts" :key="module.id" class="wire-module" :class="module.id">
        <header><span>{{ module.shortName }}</span><strong>{{ module.name }}</strong></header>
        <div class="ports">
          <button
            v-for="port in module.ports"
            :key="port"
            type="button"
            :draggable="isSource(port)"
            :class="{ source:isSource(port), target:!isSource(port), selected:selectedSource===port, connected:connectedPort(port), hinted:isHintedPort(port) }"
            :data-port="port"
            :data-testid="`port-${port}`"
            @click="usePort(port)"
            @pointerdown="isSource(port) && (selectedSource=port)"
            @dragstart="isSource(port) && onDragStart($event,port)"
            @dragover.prevent
            @drop.prevent="!isSource(port) && onDrop($event,port)"
          ><i aria-hidden="true" /> <span>{{ shortPort(port) }}</span><small>{{ isSource(port) ? 'OUT' : 'IN' }}</small></button>
        </div>
      </article>
    </div>

    <aside class="connection-list"><article v-for="connection in stageConnections" :key="connection.id" :class="{ done:assembly.connections.includes(connection.id), hinted:hintedConnection===connection.id }"><b>{{ assembly.connections.includes(connection.id) ? '●' : '○' }}</b><span><strong>{{ connection.label }}</strong><small>{{ connection.detail }}</small></span></article></aside>

    <footer class="wire-footer"><p aria-live="polite" :data-testid="`wiring-status-${kind}`">{{ status }}</p><div><button type="button" @click="undo">撤销一根</button><button type="button" @click="reset">重置本线束</button><button type="button" @click="hint">单线提示</button><button type="button" class="diagnose" :disabled="!complete" :data-testid="`wiring-continue-${kind}`" @click="diagnose">{{ kind==='address' ? 'ADDRESS TEST' : kind==='data' ? 'DATA TEST' : 'CONTROL TEST' }} →</button></div></footer>
  </div>
</template>

<style scoped>
.wiring-workbench{border:1px solid #344139;background:#080d0a;--wire:#78a57c;--wire-dark:#49644e}.wiring-workbench.data{--wire:#d39a43;--wire-dark:#76582f}.wiring-workbench.control{--wire:#9b72a0;--wire-dark:#634966}.wire-header{min-height:58px;display:flex;align-items:center;justify-content:space-between;gap:15px;padding:12px 14px;border-bottom:1px solid #344139;background:#101611}.wire-header>div{display:grid;gap:7px}.wire-header span{color:#647168;font:800 7px/1 var(--font-mono);letter-spacing:.13em}.wire-header strong{color:#b5baaa;font:700 9px/1.2 var(--font-cn)}.wire-header>b{padding:8px;color:var(--wire);border:1px solid var(--wire-dark);font:800 8px/1 var(--font-mono)}.wire-board{position:relative;min-width:800px;display:grid;grid-template-columns:repeat(5,1fr);gap:10px;padding:16px}.wire-board canvas{position:absolute;inset:0;z-index:1;pointer-events:none}.wire-module{position:relative;z-index:2;min-height:136px;border:1px solid #39463e;background:#0e140f;box-shadow:3px 3px 0 #050705}.wire-module>header{display:grid;gap:5px;padding:9px;border-bottom:1px solid #303b33;text-align:center}.wire-module header span{color:var(--wire);font:900 8px/1 var(--font-mono)}.wire-module header strong{color:#afb4a6;font:700 8px/1.2 var(--font-cn)}.ports{display:grid;gap:6px;padding:8px}.ports button{min-height:33px;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:5px;padding:5px;color:#737f76;border:1px solid #354139;background:#090e0b;text-align:left;touch-action:none}.ports i{width:9px;height:9px;border:2px solid var(--wire-dark);background:#090e0b}.ports span{font:700 6px/1.15 var(--font-mono)}.ports small{font:800 5px/1 var(--font-mono)}.ports button.source i{border-radius:50%}.ports button.target i{transform:rotate(45deg)}.ports button.selected,.ports button.hinted{color:var(--wire);border-color:var(--wire);background:#161713}.ports button.connected{color:#b8c7b6;border-color:var(--wire-dark)}.ports button.connected i{background:var(--wire);box-shadow:0 0 8px color-mix(in srgb,var(--wire) 65%,transparent)}.connection-list{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:0 13px 13px}.connection-list article{display:flex;gap:7px;padding:9px;color:#5f6b63;border:1px solid #303b33;background:#0b100d}.connection-list article>b{color:#4c5850;font:900 8px/1 var(--font-mono)}.connection-list article>span{display:grid;gap:5px}.connection-list strong{color:#7e8a80;font:700 8px/1.2 var(--font-cn)}.connection-list small{font:600 7px/1.35 var(--font-cn)}.connection-list article.done{border-color:var(--wire-dark)}.connection-list article.done>b,.connection-list article.done strong{color:var(--wire)}.connection-list article.hinted{outline:2px solid var(--wire);outline-offset:1px}.wire-footer{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px;border-top:1px solid #344139;background:#0e140f}.wire-footer p{color:#89958c;font:600 9px/1.5 var(--font-cn)}.wire-footer>div{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}.wire-footer button{padding:9px 11px;color:#7d8a80;border:1px solid #3c4940;background:#0a0f0c;font:700 8px/1 var(--font-cn)}.wire-footer button.diagnose{color:#0d160f;border-color:var(--wire);background:var(--wire)}.wire-footer button:disabled{color:#505b54;border-color:#303a33;background:#0e130f}@media(max-width:1050px){.wire-board-wrap{overflow-x:auto}.wiring-workbench{overflow-x:auto}.connection-list{min-width:800px}.wire-footer{min-width:800px}}@media(max-width:720px){.connection-list{grid-template-columns:repeat(2,1fr)}.wire-footer{align-items:flex-start;flex-direction:column}.wire-footer>div{justify-content:flex-start}}@media(prefers-reduced-motion:reduce){.ports button.connected i{box-shadow:none}}
</style>
