import { extent, linearScale, nearestSample, plotArea, ticks } from "./scale"

export type Plot = {
  name: string
  values: number[]
  formula: string
  color: string
}

export function scaleFor(inputs: number[], plots: Plot[]) {
  return { inputs, horizontal: extent(inputs), vertical: extent(...plots.map(plot => plot.values)) }
}

function surface(canvas: HTMLCanvasElement, width: number, height: number) {
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const context = canvas.getContext("2d", { alpha: false })!
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  context.lineJoin = "round"
  context.lineCap = "round"
  return context
}

function point(c: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string) {
  c.fillStyle = ink
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fill()
}

function line(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  x2: number,
  y2: number,
  ink: string,
  size = 1,
) {
  c.strokeStyle = ink
  c.lineWidth = size
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x2, y2)
  c.stroke()
}

export function prepareCurve(
  canvas: HTMLCanvasElement,
  plot: Plot,
  range: ReturnType<typeof scaleFor>,
  seed: number,
) {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (!width || !height) return

  const backdrop = document.createElement("canvas")
  const ctx = surface(canvas, width, height)
  const base = surface(backdrop, width, height)
  base.fillStyle = "#000"
  base.fillRect(0, 0, width, height)
  const small = width < 410
  const top = 25
  const bottom = height - 25
  const left = width * plotArea.left
  const end = width * plotArea.right
  const output = width * 0.82
  const { inputs, horizontal, vertical } = range
  const x = linearScale(horizontal, left, end)
  const y = linearScale(vertical, bottom, top)
  const center = x(0)
  const zero = y(0)
  const { color, values } = plot
  const first = x(inputs[0]!)
  const last = x(inputs.at(-1)!)

  for (const k of ticks(horizontal)) {
    line(base, x(k), top, x(k), bottom, "#ffffff12")
    line(base, x(k), zero - 3, x(k), zero + 3, "#ffffffaa")
  }
  for (const k of ticks(vertical)) {
    line(base, left, y(k), end, y(k), "#ffffff12")
    line(base, center - 3, y(k), center + 3, y(k), "#ffffffaa")
  }
  line(base, center, top - 4, center, bottom + 3, "#ffffff")
  line(base, left, zero, end + 9, zero, "#ffffff")
  line(base, output, top, output, bottom, "#ffffff60")
  base.fillStyle = "#fafafa"
  base.font = "italic 16px Georgia, serif"
  base.textAlign = "center"
  base.fillText("x", end + 12, zero + 17)
  base.fillText("y", center, top - 12)
  base.font = "12px Georgia, serif"
  base.fillText("0", center - 10, zero + 16)
  base.beginPath()
  values.forEach((value, index) => base.lineTo(x(inputs[index]!), y(value)))
  base.lineWidth = small ? 2.2 : 2.8
  base.strokeStyle = color
  base.stroke()

  // Each moving sample and its histogram bin use the same backend result.
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0
    return (seed + 0.5) / 4294967296
  }
  const bins = new Map<number, number>()
  const samples = inputs.map(() => {
    const index = nearestSample(inputs, (random() + random()) / 2)
    const row = y(values[index]!)
    const bin = Math.round(row / 5) * 5
    bins.set(bin, (bins.get(bin) ?? 0) + 1)
    return { x: x(inputs[index]!), y: row, time: random(), size: random() + 0.7 }
  })
  base.fillStyle = color
  base.globalAlpha = 0.78
  for (const [row, count] of bins) {
    const frequency = count / samples.length
    base.fillRect(output + 4, row - 1.8, width * 0.145 * Math.sqrt(frequency), 3.6)
  }

  function draw(phase: number, focus: number | null) {
    ctx.globalAlpha = 1
    ctx.drawImage(backdrop, 0, 0, width, height)
    ctx.fillStyle = color
    for (const item of samples) {
      const t = (phase * 2 + item.time) % 1
      const row = zero + Math.min(t / 0.24, 1) * (item.y - zero)
      const col = item.x + Math.max(0, (t - 0.24) / 0.76) * (output - 2 - item.x)
      const r = item.size * (small ? 1.2 : 1.65)
      ctx.globalAlpha = Math.min(0.9, 0.52 * item.size, t * 10, (1 - t) * 12)
      ctx.fillRect(col - r / 2, row - r / 2, r, r)
    }
    ctx.globalAlpha = 1
    const fraction = focus ?? 0.5 + 0.5 * Math.sin(phase * 2 * Math.PI)
    const index = nearestSample(inputs, fraction)
    const col = x(inputs[index]!)
    const row = y(values[index]!)
    ctx.setLineDash([3, 5])
    line(ctx, col, zero, col, row, color + "ac")
    line(ctx, col, row, output, row, color + "99")
    ctx.setLineDash([])
    point(ctx, col, zero, 2.5, color)
    point(ctx, output, row, 3, color)
    if (focus === null) point(ctx, col + (output - col) * ((phase * 4) % 1), row, 2, "#fff")
    point(ctx, col, row, 13, color + "24")
    point(ctx, col, row, 6, color)
    point(ctx, col, row, 4, "#000")
    point(ctx, col, row, 2, "#fff")
    if (focus !== null) {
      ctx.font = "12px ui-monospace, monospace"
      ctx.textAlign = "left"
      ctx.fillText(`${inputs[index]!.toFixed(2)} → ${values[index]!.toFixed(2)}`, left, 16)
    }
  }

  return {
    draw,
    position: (pixel: number) => Math.min(1, Math.max(0, (pixel - first) / (last - first))),
  }
}
