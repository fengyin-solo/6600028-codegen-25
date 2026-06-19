<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useFluidStore } from '../store/fluid'
import type { BoundaryMaterial } from '../types'

const store = useFluidStore()
const canvas = ref<HTMLCanvasElement | null>(null)

const W = 800
const H = 500

function velocityToColor(speed: number): string {
  const maxSpeed = 200
  const t = Math.min(speed / maxSpeed, 1)
  const hue = (1 - t) * 240
  const sat = 80
  const light = 40 + t * 20
  return `hsl(${hue}, ${sat}%, ${light}%)`
}

function materialToStyle(mat: BoundaryMaterial, side: 'top' | 'bottom' | 'left' | 'right'): {
  stroke: string
  lineWidth: number
  dash: number[]
  fill: string
} {
  const { restitution, adhesion } = mat

  const bounceStrength = restitution
  const stickStrength = adhesion

  const hueBounce = 45
  const hueStick = 175

  let hue: number
  let saturation: number
  let lightness: number

  if (bounceStrength > stickStrength) {
    hue = hueBounce - (bounceStrength - stickStrength) * 10
    saturation = 70 + bounceStrength * 20
    lightness = 45 + bounceStrength * 15
  } else if (stickStrength > bounceStrength) {
    hue = hueStick + (stickStrength - bounceStrength) * 10
    saturation = 70 + stickStrength * 20
    lightness = 40 + stickStrength * 15
  } else {
    hue = 210
    saturation = 30
    lightness = 45
  }

  const stroke = `hsl(${hue}, ${saturation}%, ${lightness}%)`
  const fill = `hsla(${hue}, ${saturation}%, ${lightness}%, 0.12)`

  const baseWidth = 3
  const extraWidth = Math.max(bounceStrength, stickStrength) * 5
  const lineWidth = baseWidth + extraWidth

  let dash: number[] = []
  if (bounceStrength > 0.6 && stickStrength < 0.3) {
    dash = [8, 4]
  } else if (stickStrength > 0.6 && bounceStrength < 0.3) {
    dash = [2, 3]
  } else if (bounceStrength > 0.4 && stickStrength > 0.4) {
    dash = [6, 3, 2, 3]
  }

  return { stroke, lineWidth, dash, fill }
}

function drawBoundaryWithMaterial(
  ctx: CanvasRenderingContext2D,
  mat: BoundaryMaterial,
  side: 'top' | 'bottom' | 'left' | 'right'
) {
  const style = materialToStyle(mat, side)
  const inset = 2

  ctx.save()
  ctx.strokeStyle = style.stroke
  ctx.lineWidth = style.lineWidth
  ctx.fillStyle = style.fill
  if (style.dash.length > 0) {
    ctx.setLineDash(style.dash)
  }

  const bandWidth = 10 + Math.max(mat.restitution, mat.adhesion) * 8

  ctx.beginPath()
  switch (side) {
    case 'top':
      ctx.moveTo(inset, inset)
      ctx.lineTo(W - inset, inset)
      ctx.fillRect(inset, inset, W - 2 * inset, bandWidth)
      break
    case 'bottom':
      ctx.moveTo(inset, H - inset)
      ctx.lineTo(W - inset, H - inset)
      ctx.fillRect(inset, H - inset - bandWidth, W - 2 * inset, bandWidth)
      break
    case 'left':
      ctx.moveTo(inset, inset)
      ctx.lineTo(inset, H - inset)
      ctx.fillRect(inset, inset, bandWidth, H - 2 * inset)
      break
    case 'right':
      ctx.moveTo(W - inset, inset)
      ctx.lineTo(W - inset, H - inset)
      ctx.fillRect(W - inset - bandWidth, inset, bandWidth, H - 2 * inset)
      break
  }
  ctx.stroke()
  ctx.restore()
}

function drawBoundaryLabels(ctx: CanvasRenderingContext2D) {
  if (!store.engine) return
  const boundaries = store.params.boundaries

  ctx.save()
  ctx.font = 'bold 10px monospace'
  ctx.textAlign = 'center'

  const labelOffset = 16

  const drawLabel = (text: string, x: number, y: number, mat: BoundaryMaterial, align: 'center' | 'left' | 'right' = 'center', angle = 0) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.textAlign = align

    const bg = mat.restitution > mat.adhesion
      ? `hsla(45, 80%, 50%, 0.85)`
      : mat.adhesion > mat.restitution
        ? `hsla(175, 80%, 45%, 0.85)`
        : 'rgba(100, 116, 139, 0.85)'

    const metrics = ctx.measureText(text)
    const padX = 6
    const padY = 3
    const w = metrics.width + padX * 2
    const h = 14 + padY * 2

    ctx.fillStyle = bg
    const boxX = align === 'center' ? -w / 2 : align === 'right' ? -w : 0
    ctx.fillRect(boxX, -h / 2, w, h)

    ctx.fillStyle = '#0f172a'
    ctx.fillText(text, align === 'center' ? 0 : align === 'right' ? -padX : padX, 4)
    ctx.restore()
  }

  const fmt = (r: number, a: number) => `弹${r.toFixed(1)} 吸${a.toFixed(1)}`

  drawLabel(fmt(boundaries.top.restitution, boundaries.top.adhesion), W / 2, labelOffset, boundaries.top)
  drawLabel(fmt(boundaries.bottom.restitution, boundaries.bottom.adhesion), W / 2, H - labelOffset, boundaries.bottom)
  drawLabel(fmt(boundaries.left.restitution, boundaries.left.adhesion), labelOffset + 2, H / 2, boundaries.left, 'center', -Math.PI / 2)
  drawLabel(fmt(boundaries.right.restitution, boundaries.right.adhesion), W - labelOffset - 2, H / 2, boundaries.right, 'center', Math.PI / 2)

  ctx.restore()
}

function draw() {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = '#0c1222'
  ctx.fillRect(0, 0, W, H)

  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 0.3
  for (let x = 0; x < W; x += 50) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }
  for (let y = 0; y < H; y += 50) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }

  if (!store.engine) return

  const boundaries = store.params.boundaries
  drawBoundaryWithMaterial(ctx, boundaries.top, 'top')
  drawBoundaryWithMaterial(ctx, boundaries.bottom, 'bottom')
  drawBoundaryWithMaterial(ctx, boundaries.left, 'left')
  drawBoundaryWithMaterial(ctx, boundaries.right, 'right')

  const gridSize = 20
  const gw = Math.ceil(W / gridSize)
  const gh = Math.ceil(H / gridSize)
  const densityGrid = new Float32Array(gw * gh)
  for (const p of store.engine.particles) {
    const gx = Math.floor(p.x / gridSize)
    const gy = Math.floor(p.y / gridSize)
    if (gx >= 0 && gx < gw && gy >= 0 && gy < gh) {
      densityGrid[gy * gw + gx] += p.density
    }
  }
  const maxDens = Math.max(...densityGrid, 1)
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const d = densityGrid[gy * gw + gx]
      if (d > 0) {
        const alpha = Math.min(d / maxDens * 0.15, 0.15)
        ctx.fillStyle = `rgba(59, 130, 246, ${alpha})`
        ctx.fillRect(gx * gridSize, gy * gridSize, gridSize, gridSize)
      }
    }
  }

  const particles = store.engine.particles
  for (const p of particles) {
    const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy)
    const color = velocityToColor(speed)
    const radius = 4

    ctx.beginPath()
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }

  drawBoundaryLabels(ctx)

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.fillRect(W - 80, 5, 75, 22)
  ctx.fillStyle = '#22c55e'
  ctx.font = 'bold 12px monospace'
  ctx.fillText(`FPS: ${store.fps}`, W - 74, 20)

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.fillRect(W - 120, 30, 115, 22)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '11px monospace'
  ctx.fillText(`Frame: ${store.frameCount}`, W - 114, 44)

  ctx.save()
  ctx.font = '9px monospace'
  ctx.fillStyle = 'rgba(148, 163, 184, 0.6)'
  ctx.textAlign = 'left'
  const legendY = H - 8
  ctx.fillText('━ 黄色虚线=高反弹', 8, legendY - 12)
  ctx.fillText('━ 青色密线=高吸附', 8, legendY)
  ctx.restore()
}

let raf: number | null = null
function animate() {
  draw()
  raf = requestAnimationFrame(animate)
}

function onClick(e: MouseEvent) {
  if (!store.engine || !canvas.value) return
  const rect = canvas.value.getBoundingClientRect()
  const scaleX = W / rect.width
  const scaleY = H / rect.height
  const x = (e.clientX - rect.left) * scaleX
  const y = (e.clientY - rect.top) * scaleY
  store.engine.applyImpulse(x, y, 300)
}

onMounted(() => {
  animate()
})

onUnmounted(() => {
  if (raf) cancelAnimationFrame(raf)
})
</script>

<template>
  <div class="relative">
    <canvas
      ref="canvas"
      :width="W"
      :height="H"
      class="rounded-lg border border-gray-700 cursor-crosshair w-full max-w-[800px]"
      @click="onClick"
    />
  </div>
</template>
