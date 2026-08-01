<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { BinaryState } from '../../lib/logicGates'
import type { LatchValue } from '../../lib/memory'

const props = defineProps<{
  set: BinaryState
  reset: BinaryState
  q: LatchValue
  qBar: LatchValue
}>()

const canvas = ref<HTMLCanvasElement | null>(null)
let observer: ResizeObserver | undefined

const display = (value: LatchValue) => value === null ? '?' : String(value)
const ariaLabel = computed(() => (
  `两个交叉连接的或非门组成 RS 锁存器。S 为 ${props.set}，R 为 ${props.reset}，Q 为 ${display(props.q)}，Q 反相为 ${display(props.qBar)}`
))

function wire(
  context: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  value: LatchValue,
) {
  context.save()
  context.strokeStyle = value === null ? '#c87867' : value === 1 ? '#e4a744' : '#4c5a51'
  context.lineWidth = value === 1 ? 4 : 3
  context.shadowColor = value === 1 ? 'rgba(228, 167, 68, .55)' : 'transparent'
  context.shadowBlur = value === 1 ? 8 : 0
  if (value === null) context.setLineDash([7, 5])
  context.beginPath()
  points.forEach(([x, y], index) => index === 0 ? context.moveTo(x, y) : context.lineTo(x, y))
  context.stroke()
  context.restore()
}

function text(
  context: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  align: CanvasTextAlign = 'center',
  color = '#9eaa9f',
) {
  context.save()
  context.fillStyle = color
  context.font = '700 11px Consolas, monospace'
  context.textAlign = align
  context.fillText(value, x, y)
  context.restore()
}

function norGate(
  context: CanvasRenderingContext2D,
  left: number,
  centerY: number,
) {
  const width = 118
  const height = 72
  const right = left + width
  const top = centerY - height / 2
  const bottom = centerY + height / 2
  context.save()
  context.fillStyle = '#111813'
  context.strokeStyle = '#c8ba8e'
  context.lineWidth = 3
  context.beginPath()
  context.moveTo(left, top)
  context.quadraticCurveTo(left + width * .28, centerY, left, bottom)
  context.quadraticCurveTo(left + width * .62, bottom, right, centerY)
  context.quadraticCurveTo(left + width * .62, top, left, top)
  context.closePath()
  context.fill()
  context.stroke()
  context.beginPath()
  context.fillStyle = '#0b100d'
  context.arc(right + 8, centerY, 8, 0, Math.PI * 2)
  context.fill()
  context.stroke()
  context.restore()
  text(context, 'NOR', left + 58, centerY + 4, 'center', '#ddc688')
  return { left, right: right + 16, centerY, inputTop: centerY - 17, inputBottom: centerY + 17 }
}

function draw() {
  const element = canvas.value
  if (!element) return
  let context: CanvasRenderingContext2D | null = null
  try { context = element.getContext('2d') } catch { return }
  if (!context) return

  const width = Math.max(560, Math.round(element.getBoundingClientRect().width || 720))
  const height = 310
  const scale = Math.max(1, window.devicePixelRatio || 1)
  element.width = width * scale
  element.height = height * scale
  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.clearRect(0, 0, width, height)

  context.save()
  context.strokeStyle = '#18221c'
  context.lineWidth = 1
  for (let x = 12; x < width; x += 24) {
    context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke()
  }
  for (let y = 14; y < height; y += 24) {
    context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke()
  }
  context.restore()

  const gateLeft = Math.max(220, width * .36)
  const top = norGate(context, gateLeft, 92)
  const bottom = norGate(context, gateLeft, 218)
  const outputEnd = width - 58
  const feedbackRight = width - 112
  const feedbackLeft = 155

  wire(context, [[52, top.inputTop], [top.left + 8, top.inputTop]], props.reset)
  wire(context, [[52, bottom.inputBottom], [bottom.left + 8, bottom.inputBottom]], props.set)
  text(context, `R=${props.reset}`, 55, top.inputTop - 10, 'left')
  text(context, `S=${props.set}`, 55, bottom.inputBottom - 10, 'left')

  wire(context, [[top.right, top.centerY], [outputEnd, top.centerY]], props.q)
  wire(context, [[bottom.right, bottom.centerY], [outputEnd, bottom.centerY]], props.qBar)
  text(context, `Q=${display(props.q)}`, outputEnd - 2, top.centerY - 13, 'right', props.q === null ? '#d6816e' : '#d9b363')
  text(context, `Q̅=${display(props.qBar)}`, outputEnd - 2, bottom.centerY + 25, 'right', props.qBar === null ? '#d6816e' : '#d9b363')

  wire(context, [
    [feedbackRight, top.centerY], [feedbackRight, 158], [feedbackLeft, 158],
    [feedbackLeft, bottom.inputTop], [bottom.left + 8, bottom.inputTop],
  ], props.q)
  wire(context, [
    [feedbackRight - 24, bottom.centerY], [feedbackRight - 24, 151], [feedbackLeft + 28, 151],
    [feedbackLeft + 28, top.inputBottom], [top.left + 8, top.inputBottom],
  ], props.qBar)
  text(context, 'Q 回到下面 NOR', feedbackRight - 3, 146, 'right', '#68766c')
  text(context, 'Q̅ 回到上面 NOR', feedbackLeft + 23, 141, 'left', '#68766c')
}

watch(() => [props.set, props.reset, props.q, props.qBar], () => nextTick(draw))

onMounted(() => {
  draw()
  if (typeof ResizeObserver !== 'undefined' && canvas.value) {
    observer = new ResizeObserver(draw)
    observer.observe(canvas.value)
  } else {
    window.addEventListener('resize', draw)
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', draw)
})
</script>

<template>
  <div class="latch-diagram">
    <canvas ref="canvas" role="img" :aria-label="ariaLabel">{{ ariaLabel }}</canvas>
    <footer><span>CROSS-COUPLED NOR</span><strong>输出互相成为对方的输入</strong></footer>
  </div>
</template>

<style scoped>
.latch-diagram { min-width: 0; overflow-x: auto; border: 1px solid #3a483e; background: #080d0a; }
canvas { width: 100%; min-width: 560px; height: 310px; display: block; }
footer {
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 13px;
  border-top: 1px solid #2f3a32;
  background: #0d130f;
}
footer span,
footer strong { font: 700 8px/1 var(--font-mono); letter-spacing: .1em; }
footer span { color: #56645a; }
footer strong { color: #d5b96f; }
</style>

