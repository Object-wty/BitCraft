<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { gateDefinitions, type BinaryState, type GateType } from '../../lib/logicGates'

const props = defineProps<{
  type: GateType
  inputA: BinaryState
  inputB?: BinaryState
  output: BinaryState
}>()

const canvas = ref<HTMLCanvasElement | null>(null)
let resizeObserver: ResizeObserver | undefined

const definition = computed(() => gateDefinitions[props.type])
const accessibleLabel = computed(() => {
  const inputs = definition.value.arity === 2
    ? `输入 A 为 ${props.inputA}，输入 B 为 ${props.inputB ?? 0}`
    : `输入 A 为 ${props.inputA}`
  return `${definition.value.name}逻辑符号，${inputs}，输出 Y 为 ${props.output}`
})

function setupCanvas(context: CanvasRenderingContext2D, element: HTMLCanvasElement) {
  const rect = element.getBoundingClientRect()
  const width = Math.max(360, Math.round(rect.width || 560))
  const height = 220
  const scale = Math.max(1, window.devicePixelRatio || 1)

  element.width = width * scale
  element.height = height * scale
  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.clearRect(0, 0, width, height)

  return { width, height }
}

function drawGrid(context: CanvasRenderingContext2D, width: number, height: number) {
  context.save()
  context.strokeStyle = '#18221c'
  context.lineWidth = 1
  for (let x = 12; x < width; x += 24) {
    context.beginPath()
    context.moveTo(x, 0)
    context.lineTo(x, height)
    context.stroke()
  }
  for (let y = 14; y < height; y += 24) {
    context.beginPath()
    context.moveTo(0, y)
    context.lineTo(width, y)
    context.stroke()
  }
  context.restore()
}

function drawWire(
  context: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  state: BinaryState,
) {
  context.save()
  context.strokeStyle = state === 1 ? '#e9ac4d' : '#526057'
  context.lineWidth = state === 1 ? 4 : 3
  context.shadowColor = state === 1 ? 'rgba(233, 172, 77, 0.55)' : 'transparent'
  context.shadowBlur = state === 1 ? 9 : 0
  context.beginPath()
  context.moveTo(startX, startY)
  context.lineTo(endX, endY)
  context.stroke()
  context.restore()
}

function drawNode(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  state: BinaryState,
) {
  context.save()
  context.fillStyle = state === 1 ? '#f1c46a' : '#7d8b80'
  context.font = '700 12px Consolas, monospace'
  context.textAlign = 'center'
  context.fillText(label, x, y - 14)
  context.beginPath()
  context.fillStyle = state === 1 ? '#ffd77d' : '#4f5e54'
  context.arc(x, y, 5, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = '#9ba79d'
  context.font = '700 10px Consolas, monospace'
  context.fillText(String(state), x, y + 24)
  context.restore()
}

function drawGateBody(
  context: CanvasRenderingContext2D,
  type: GateType,
  left: number,
  top: number,
  gateWidth: number,
  gateHeight: number,
) {
  const right = left + gateWidth
  const bottom = top + gateHeight
  const centerY = top + gateHeight / 2
  context.save()
  context.fillStyle = '#111813'
  context.strokeStyle = '#cbbd91'
  context.lineWidth = 4
  context.shadowColor = 'rgba(217, 171, 84, 0.15)'
  context.shadowBlur = 8
  context.beginPath()

  if (type === 'and') {
    context.moveTo(left, top)
    context.lineTo(left + gateWidth * 0.46, top)
    context.bezierCurveTo(right, top, right, bottom, left + gateWidth * 0.46, bottom)
    context.lineTo(left, bottom)
    context.closePath()
  } else if (type === 'or' || type === 'xor' || type === 'nor') {
    context.moveTo(left + 3, top)
    context.quadraticCurveTo(left + gateWidth * 0.32, centerY, left + 3, bottom)
    context.quadraticCurveTo(left + gateWidth * 0.62, bottom, right, centerY)
    context.quadraticCurveTo(left + gateWidth * 0.62, top, left + 3, top)
    context.closePath()
  } else {
    context.moveTo(left, top)
    context.lineTo(right - (type === 'not' ? 12 : 0), centerY)
    context.lineTo(left, bottom)
    context.closePath()
  }

  context.fill()
  context.stroke()

  if (type === 'xor') {
    context.beginPath()
    context.moveTo(left - 12, top)
    context.quadraticCurveTo(left + gateWidth * 0.18, centerY, left - 12, bottom)
    context.stroke()
  }

  if (type === 'not') {
    context.beginPath()
    context.fillStyle = '#0c110e'
    context.arc(right - 4, centerY, 9, 0, Math.PI * 2)
    context.fill()
    context.stroke()
  }

  if (type === 'nor') {
    context.beginPath()
    context.fillStyle = '#0c110e'
    context.arc(right + 5, centerY, 9, 0, Math.PI * 2)
    context.fill()
    context.stroke()
  }
  context.restore()
}

function draw() {
  const element = canvas.value
  if (!element) return

  let context: CanvasRenderingContext2D | null = null
  try {
    context = element.getContext('2d')
  } catch {
    return
  }
  if (!context) return

  const { width, height } = setupCanvas(context, element)
  drawGrid(context, width, height)

  const centerY = height / 2
  const gateWidth = Math.min(150, width * 0.3)
  const gateHeight = 110
  const left = (width - gateWidth) / 2
  const right = left + gateWidth
  const inputStart = 48
  const outputEnd = width - 48
  const inputYs = definition.value.arity === 2 ? [centerY - 28, centerY + 28] : [centerY]

  drawGateBody(context, props.type, left, centerY - gateHeight / 2, gateWidth, gateHeight)

  drawWire(context, inputStart, inputYs[0]!, left + 2, inputYs[0]!, props.inputA)
  drawNode(context, inputStart, inputYs[0]!, 'A', props.inputA)

  if (definition.value.arity === 2) {
    const inputB = props.inputB ?? 0
    drawWire(context, inputStart, inputYs[1]!, left + 2, inputYs[1]!, inputB)
    drawNode(context, inputStart, inputYs[1]!, 'B', inputB)
  }

  const outputStart = props.type === 'not' || props.type === 'nor' ? right + 14 : right - 1
  drawWire(context, outputStart, centerY, outputEnd, centerY, props.output)
  drawNode(context, outputEnd, centerY, 'Y', props.output)

  context.save()
  context.fillStyle = '#d8c89c'
  context.font = '800 14px Consolas, monospace'
  context.textAlign = 'center'
  context.fillText(definition.value.englishName, width / 2, centerY + 5)
  context.restore()
}

watch(
  () => [props.type, props.inputA, props.inputB, props.output],
  () => nextTick(draw),
)

onMounted(() => {
  draw()
  if (typeof ResizeObserver !== 'undefined' && canvas.value) {
    resizeObserver = new ResizeObserver(draw)
    resizeObserver.observe(canvas.value)
  } else {
    window.addEventListener('resize', draw)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', draw)
})
</script>

<template>
  <div class="symbol-frame">
    <canvas ref="canvas" role="img" :aria-label="accessibleLabel">
      {{ accessibleLabel }}
    </canvas>
    <div class="symbol-caption" aria-hidden="true">
      <span>ANSI LOGIC SYMBOL</span>
      <strong>{{ definition.expression }}</strong>
    </div>
  </div>
</template>

<style scoped>
.symbol-frame {
  min-width: 0;
  border: 1px solid #3b4a40;
  background: #090e0b;
  box-shadow: inset 0 0 24px rgba(0, 0, 0, 0.42);
}

canvas {
  width: 100%;
  height: 220px;
  display: block;
}

.symbol-caption {
  min-height: 46px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 0 14px;
  border-top: 1px solid #2f3b33;
  background: #0d130f;
}

.symbol-caption span {
  color: #59685e;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: 0.14em;
}

.symbol-caption strong {
  color: #d8bd78;
  font: 800 14px/1 var(--font-mono);
}
</style>
