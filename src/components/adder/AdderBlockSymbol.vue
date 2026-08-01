<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { BinaryState } from '../../lib/logicGates'

type AdderSymbolKind = 'half' | 'full'

const props = withDefaults(defineProps<{
  kind: AdderSymbolKind
  inputA?: BinaryState
  inputB?: BinaryState
  carryIn?: BinaryState
  sum?: BinaryState
  carryOut?: BinaryState
}>(), {
  inputA: 0,
  inputB: 0,
  carryIn: 0,
  sum: 0,
  carryOut: 0,
})

const canvas = ref<HTMLCanvasElement | null>(null)
let observer: ResizeObserver | undefined

const title = computed(() => {
  if (props.kind === 'half') return 'HALF ADDER'
  return 'FULL ADDER'
})

const ariaLabel = computed(() => {
  const carry = props.kind === 'full' ? `，进位输入 CI 为 ${props.carryIn}` : ''
  return `${title.value} 方块符号，A 为 ${props.inputA}，B 为 ${props.inputB}${carry}，和 S 为 ${props.sum}，进位 CO 为 ${props.carryOut}`
})

function drawLine(
  context: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  value: BinaryState,
) {
  context.save()
  context.strokeStyle = value ? '#e4a744' : '#536158'
  context.lineWidth = value ? 4 : 3
  context.shadowColor = value ? 'rgba(228, 167, 68, .55)' : 'transparent'
  context.shadowBlur = value ? 8 : 0
  context.beginPath()
  context.moveTo(x1, y1)
  context.lineTo(x2, y2)
  context.stroke()
  context.restore()
}

function drawText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: CanvasTextAlign = 'center',
  color = '#aab5aa',
) {
  context.save()
  context.fillStyle = color
  context.font = '700 11px Consolas, monospace'
  context.textAlign = align
  context.fillText(text, x, y)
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

  const width = Math.max(360, Math.round(element.getBoundingClientRect().width || 560))
  const height = 230
  const scale = Math.max(1, window.devicePixelRatio || 1)
  element.width = width * scale
  element.height = height * scale
  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.clearRect(0, 0, width, height)

  context.save()
  context.strokeStyle = '#17221b'
  context.lineWidth = 1
  for (let x = 12; x < width; x += 24) {
    context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke()
  }
  for (let y = 14; y < height; y += 24) {
    context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke()
  }
  context.restore()

  const boxWidth = Math.min(190, width * 0.4)
  const boxHeight = props.kind === 'full' ? 145 : 125
  const left = (width - boxWidth) / 2
  const top = (height - boxHeight) / 2
  const right = left + boxWidth
  const inputYs = props.kind === 'full'
    ? [top + 35, top + boxHeight / 2, top + boxHeight - 35]
    : [top + 39, top + boxHeight - 39]
  const outputYs = [top + 39, top + boxHeight - 39]

  context.save()
  context.fillStyle = '#111813'
  context.strokeStyle = '#c9bc91'
  context.lineWidth = 4
  context.shadowColor = 'rgba(214, 169, 80, .16)'
  context.shadowBlur = 10
  context.fillRect(left, top, boxWidth, boxHeight)
  context.strokeRect(left, top, boxWidth, boxHeight)
  context.restore()

  drawLine(context, 45, inputYs[0]!, left, inputYs[0]!, props.inputA)
  drawLine(context, 45, inputYs[1]!, left, inputYs[1]!, props.inputB)
  drawText(context, `A=${props.inputA}`, 49, inputYs[0]! - 10, 'left')
  drawText(context, `B=${props.inputB}`, 49, inputYs[1]! - 10, 'left')

  if (props.kind === 'full') {
    drawLine(context, 45, inputYs[2]!, left, inputYs[2]!, props.carryIn)
    drawText(context, `CI=${props.carryIn}`, 49, inputYs[2]! - 10, 'left')
  }

  drawLine(context, right, outputYs[0]!, width - 45, outputYs[0]!, props.sum)
  drawLine(context, right, outputYs[1]!, width - 45, outputYs[1]!, props.carryOut)
  drawText(context, `S=${props.sum}`, width - 49, outputYs[0]! - 10, 'right')
  drawText(context, `CO=${props.carryOut}`, width - 49, outputYs[1]! - 10, 'right')

  drawText(context, title.value, width / 2, height / 2 + 4, 'center', '#e0c88c')
  drawText(
    context,
    props.kind === 'half' ? 'XOR + AND' : 'HA + HA + OR',
    width / 2,
    height / 2 + 24,
    'center',
    '#69776d',
  )
}

watch(() => [props.kind, props.inputA, props.inputB, props.carryIn, props.sum, props.carryOut], () => nextTick(draw))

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
  <div class="adder-symbol">
    <canvas ref="canvas" role="img" :aria-label="ariaLabel">{{ ariaLabel }}</canvas>
    <div><span>ENCAPSULATED SYMBOL</span><strong>{{ title }}</strong></div>
  </div>
</template>

<style scoped>
.adder-symbol {
  min-width: 0;
  border: 1px solid #39483e;
  background: #080d0a;
}

canvas {
  width: 100%;
  height: 230px;
  display: block;
}

.adder-symbol > div {
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 13px;
  border-top: 1px solid #2f3a32;
  background: #0d130f;
}

span,
strong {
  font: 700 8px/1 var(--font-mono);
  letter-spacing: .12em;
}

span { color: #56645a; }
strong { color: #d5b96f; }
</style>
