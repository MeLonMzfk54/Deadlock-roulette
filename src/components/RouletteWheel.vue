<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { RouletteItem } from '../types/deadlock'
import { SLOT_COLORS } from '../types/deadlock'

const props = withDefaults(
  defineProps<{
    items: RouletteItem[]
    spinning: boolean
    size?: number
    duration?: number
    extraSpinsMin?: number
    extraSpinsMax?: number
  }>(),
  {
    size: 420,
    duration: 3000,
    extraSpinsMin: 5,
    extraSpinsMax: 8,
  },
)

const emit = defineEmits<{
  spinEnd: [item: RouletteItem]
}>()

const TAU = Math.PI * 2

const canvasRef = ref<HTMLCanvasElement | null>(null)
const rotation = ref(0)
const highlightIndex = ref<number | null>(null)
const animating = ref(false)

/** Во время спина не трогаем Vue-реактивность на каждом кадре. */
let spinRotation = 0

function modTau(angle: number): number {
  return ((angle % TAU) + TAU) % TAU
}

function rotationForIndex(index: number, count: number): number {
  const slice = TAU / count
  return modTau(-(index * slice + slice / 2))
}

function currentRotation(): number {
  return animating.value ? spinRotation : rotation.value
}

const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1

const canvasSize = computed(() => props.size)

const segmentColors = computed(() =>
  props.items.map((item, i) => {
    const base = SLOT_COLORS[item.slotType]
    return i % 2 === 0 ? `${base}33` : `${base}55`
  }),
)

const imageCache = new Map<string, HTMLImageElement>()

let layerCanvas: HTMLCanvasElement | null = null
let layerKey = ''

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function drawEmpty(ctx: CanvasRenderingContext2D, s: number) {
  const cx = s / 2
  const cy = s / 2
  ctx.clearRect(0, 0, s, s)
  ctx.beginPath()
  ctx.arc(cx, cy, s / 2 - 12, 0, Math.PI * 2)
  ctx.strokeStyle = '#2a3142'
  ctx.lineWidth = 3
  ctx.setLineDash([8, 8])
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#6b7289'
  ctx.font = '600 14px Rajdhani, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('Пусто', cx, cy)
}

function drawPointer(ctx: CanvasRenderingContext2D, s: number, withGlow: boolean) {
  const cx = s / 2
  const cy = s / 2
  const radius = s / 2 - 12
  ctx.save()
  ctx.translate(cx, cy - radius - 4)
  ctx.beginPath()
  ctx.moveTo(-14, 0)
  ctx.lineTo(14, 0)
  ctx.lineTo(0, 22)
  ctx.closePath()
  ctx.fillStyle = '#e8dcc4'
  if (withGlow) {
    ctx.shadowColor = 'rgba(201, 162, 39, 0.6)'
    ctx.shadowBlur = 12
  }
  ctx.fill()
  ctx.restore()
}

function drawWheelSegments(
  ctx: CanvasRenderingContext2D,
  rot: number,
  highlight: number | null,
  s: number,
  lite: boolean,
) {
  const n = props.items.length
  if (n === 0) return

  const cx = s / 2
  const cy = s / 2
  const radius = s / 2 - 12
  const slice = TAU / n

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rot)

  for (let i = 0; i < n; i++) {
    const start = i * slice - Math.PI / 2
    const end = start + slice
    const isHighlight = highlight === i

    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, radius, start, end)
    ctx.closePath()

    ctx.fillStyle = segmentColors.value[i] ?? '#252b3d'
    ctx.fill()

    if (isHighlight) {
      ctx.strokeStyle = SLOT_COLORS[props.items[i]!.slotType]
      ctx.lineWidth = 4
      ctx.stroke()
    } else {
      ctx.strokeStyle = '#3d4658'
      ctx.lineWidth = 1
      ctx.stroke()
    }

    if (!lite) {
      ctx.save()
      ctx.rotate(start + slice / 2)
      ctx.translate(radius * 0.62, 0)
      ctx.rotate(Math.PI / 2)

      const item = props.items[i]!
      const imgSize = Math.min(36, radius * 0.22)
      const cached = imageCache.get(item.image)

      if (cached?.complete && cached.naturalWidth) {
        ctx.drawImage(cached, -imgSize / 2, -imgSize / 2, imgSize, imgSize)
      }

      ctx.fillStyle = isHighlight ? '#f5f0e6' : '#b8c0d4'
      ctx.font = `600 ${n > 12 ? 9 : 11}px Rajdhani, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'

      const label = item.name.length > 14 ? `${item.name.slice(0, 12)}…` : item.name
      ctx.fillText(label, 0, imgSize / 2 + 4)

      ctx.restore()
    }
  }

  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2)
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.18)
  grad.addColorStop(0, '#2a3142')
  grad.addColorStop(1, '#12151c')
  ctx.fillStyle = grad
  ctx.fill()
  ctx.strokeStyle = '#c9a227'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.restore()
}

function layerCacheKey(s: number): string {
  return `${s}:${props.items.map((i) => i.id).join('\0')}`
}

function invalidateLayer() {
  layerKey = ''
  layerCanvas = null
}

function ensureLayer(s: number) {
  const key = layerCacheKey(s)
  if (layerCanvas && layerKey === key) return

  layerCanvas = document.createElement('canvas')
  layerCanvas.width = s * dpr
  layerCanvas.height = s * dpr
  const ctx = layerCanvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, s, s)
  drawWheelSegments(ctx, 0, null, s, false)
  layerKey = key
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  rot: number,
  highlight: number | null,
  s: number,
  fastSpin: boolean,
) {
  const n = props.items.length
  if (n === 0) {
    drawEmpty(ctx, s)
    return
  }

  ctx.clearRect(0, 0, s, s)

  if (fastSpin && highlight === null) {
    ensureLayer(s)
    if (layerCanvas) {
      const cx = s / 2
      const cy = s / 2
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(rot)
      ctx.drawImage(
        layerCanvas,
        0,
        0,
        layerCanvas.width,
        layerCanvas.height,
        -cx,
        -cy,
        s,
        s,
      )
      ctx.restore()
      drawPointer(ctx, s, false)
      return
    }
  }

  drawWheelSegments(ctx, rot, highlight, s, false)
  drawPointer(ctx, s, true)
}

function preloadImages(items: RouletteItem[]) {
  for (const item of items) {
    if (imageCache.has(item.image)) continue
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = item.image
    img.onload = () => {
      invalidateLayer()
      redraw()
    }
    imageCache.set(item.image, img)
  }
}

function redraw() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const s = canvasSize.value
  if (props.items.length === 0) {
    drawEmpty(ctx, s)
    return
  }
  drawWheel(ctx, currentRotation(), highlightIndex.value, s, animating.value)
}

function setupCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  const s = canvasSize.value
  canvas.width = s * dpr
  canvas.height = s * dpr
  canvas.style.width = `${s}px`
  canvas.style.height = `${s}px`
  const ctx = canvas.getContext('2d', { alpha: true })
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  invalidateLayer()
  redraw()
}

function spin(): Promise<RouletteItem | null> {
  const n = props.items.length
  if (n < 2) return Promise.resolve(null)

  const winnerIndex = Math.floor(Math.random() * n)
  const slice = TAU / n
  const minSpins = props.extraSpinsMin
  const maxSpins = Math.max(props.extraSpinsMax, minSpins)
  const extraSpins = minSpins + Math.floor(Math.random() * (maxSpins - minSpins + 1))
  const targetRotation =
    rotation.value + extraSpins * TAU - (winnerIndex * slice + slice / 2)

  const startRotation = rotation.value
  const delta = targetRotation - startRotation
  const duration = props.duration
  const startTime = performance.now()

  animating.value = true
  highlightIndex.value = null
  spinRotation = startRotation
  ensureLayer(canvasSize.value)

  return new Promise((resolve) => {
    function frame(now: number) {
      const elapsed = now - startTime
      const t = Math.min(elapsed / duration, 1)
      spinRotation = startRotation + delta * easeOutCubic(t)
      redraw()

      if (t < 1) {
        requestAnimationFrame(frame)
      } else {
        rotation.value = rotationForIndex(winnerIndex, n)
        spinRotation = rotation.value
        highlightIndex.value = winnerIndex
        animating.value = false
        redraw()
        const winner = props.items[winnerIndex]!
        emit('spinEnd', winner)
        resolve(winner)
      }
    }
    requestAnimationFrame(frame)
  })
}

defineExpose({ spin })

let resizeObserver: ResizeObserver | undefined

onMounted(() => {
  setupCanvas()
  preloadImages(props.items)
  resizeObserver = new ResizeObserver(() => setupCanvas())
  if (canvasRef.value) resizeObserver.observe(canvasRef.value)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})

watch(
  () => props.items.map((i) => i.id).join('\0'),
  (ids, prevIds) => {
    preloadImages(props.items)
    invalidateLayer()
    if (!animating.value && ids !== prevIds) {
      rotation.value = 0
      highlightIndex.value = null
      redraw()
    }
  },
)

watch(canvasSize, () => {
  setupCanvas()
})

watch(
  () => highlightIndex.value,
  () => {
    if (!animating.value) redraw()
  },
)

watch(rotation, () => {
  if (!animating.value) redraw()
})
</script>

<template>
  <div class="relative flex flex-col items-center">
    <div
      class="rounded-full p-1 shadow-[0_0_60px_rgba(123,92,255,0.2)]"
      :class="{ 'animate-pulse': spinning && animating && size <= 480 }"
      style="background: linear-gradient(135deg, #3d4658, #c9a22744, #7b5cff44)"
    >
      <canvas
        ref="canvasRef"
        class="block rounded-full"
        :width="canvasSize"
        :height="canvasSize"
        role="img"
        :aria-label="items.length ? `Колесо с ${items.length} предметами` : 'Пустое колесо'"
      />
    </div>
    <p
      v-if="items.length < 2"
      class="mt-4 text-center text-sm text-dl-muted"
    >
      Добавьте минимум 2 предмета в колесо
    </p>
  </div>
</template>
