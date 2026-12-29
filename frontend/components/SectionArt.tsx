import { useEffect, useRef } from "react"

export type Motif =
  | "surface"
  | "cell"
  | "tree"
  | "standards"
  | "orbit"
  | "carbon"
  | "chip"
  | "hardware"
  | "wave"
  | "compare"
  | "build"
  | "evaluate"
type Point = [number, number]
const { sin, cos, PI } = Math

// Header and section illustrations are decorative. Draw at the current screen resolution.
export function SectionArt({ motif }: { motif: Motif }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const node = ref.current!
    const ctx = node.getContext("2d")!
    const paint = () => {
      const width = node.clientWidth
      const height = node.clientHeight
      if (!width || !height) return
      const ratio = Math.min(2, devicePixelRatio || 1)
      node.width = Math.round(width * ratio)
      node.height = Math.round(height * ratio)
      const color = getComputedStyle(node).color
      const scale = ratio * Math.min(width / 320, height / 168)
      ctx.translate(node.width / 2, node.height / 2)
      ctx.scale(scale, scale)
      ctx.lineJoin = ctx.lineCap = "round"

      const dot = ([x, y]: Point, r: number, alpha = 1, ink = color) => {
        ctx.fillStyle = ink
        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(x, y, r, 0, PI * 2)
        ctx.fill()
      }

      const path = (points: Point[], alpha: number, weight = 0.8, fill?: string, ink = color) => {
        ctx.beginPath()
        points.forEach(([x, y]) => ctx.lineTo(x, y))
        if (fill) {
          ctx.globalAlpha = 0.95
          ctx.fillStyle = fill
          ctx.fill()
        }
        ctx.strokeStyle = ink
        ctx.globalAlpha = alpha
        ctx.lineWidth = weight
        ctx.stroke()
      }

      const curve = (point: (t: number) => Point) =>
        Array.from({ length: 121 }, (_, i) => point(i / 120))

      if (motif === "wave") {
        ctx.setTransform(node.width / 580, 0, 0, node.height / 240, 0, 0)
        const tint = ctx.createLinearGradient(0, 0, 560, 0)
        tint.addColorStop(0, "#f992ad")
        tint.addColorStop(0.44, "#f891a6")
        tint.addColorStop(0.58, "#97b6ee")
        tint.addColorStop(0.8, "#69efce")
        ctx.fillStyle = tint
        for (let i = 0; i < 53; i++) {
          const z = i / 52
          for (let j = 0; j < 145; j++) {
            const x = j * 4.2 - 13 + 25 * sin(Math.PI * z)
            const wave = sin(x / 55 - z * 2) * cos(x / 110 + 3 * z)
            const y =
              98 +
              z * 70 +
              40 * wave +
              22 * cos(x / 74 + z * 4) -
              95 * Math.exp(-((x - 358 - 65 * z) ** 2 / 3600 + (z - 0.38) ** 2 / 0.08))
            ctx.globalAlpha = 0.13 + 0.55 * z * z + 0.29 * wave * wave
            ctx.beginPath()
            ctx.arc(x, y, 0.58 + z * 0.68, 0, PI * 2)
            ctx.fill()
          }
        }
      } else if (motif === "hardware") {
        for (let side = 0; side < 4; side++) {
          ctx.rotate(PI / 2)
          path(
            [
              [-46, -46],
              [46, -46],
            ],
            0.94,
            1.4,
          )
          path(
            [
              [-36, -36],
              [36, -36],
            ],
            0.45,
          )
          for (let i = -4; i <= 4; i++) {
            const x = i * 9
            const end: Point = [x * 1.5, -76 + (i % 2 ? 8 : 0)]
            path([[x, -37], [x, -51], [end[0], -63], end], 0.66, 1.15)
            dot(end, 2.1)
          }
        }
        for (let x = -3; x <= 3; x++) {
          for (let y = -3; y <= 3; y++) dot([x * 9, y * 9], 2.6, 1 - (x * x + y * y) / 25)
        }
      } else if (motif === "compare") {
        for (let x = -108; x <= 108; x += 12) {
          for (let y = -60; y <= 60; y += 12) dot([x, y], 0.9, 0.22)
        }
        for (const sign of [-1, 1]) {
          const ink = sign === 1 ? color : "#8ee8cd"
          const points = curve(t => [224 * t - 112, -48 * Math.tanh((t - 0.5) * 7) * sign])
          path(points, 0.08, 8, undefined, ink)
          path(points, 0.92, 1.8, undefined, ink)
          for (const i of [8, 33, 78, 105]) {
            dot(points[i]!, 7, 0.14, ink)
            dot(points[i]!, 2.8, 1, ink)
          }
        }
      } else if (motif === "build") {
        let previous: Point[] = []
        for (const [i, count] of [2, 4, 5, 3, 1].entries()) {
          const layer = Array.from(
            { length: count },
            (_, j): Point => [(i - 2) * 51, (j - (count - 1) / 2) * 29],
          )
          for (const p of layer) {
            for (const q of previous) path([q, p], 0.32)
            dot(p, 10, 0.12)
            dot(p, 4.5)
            dot(p, 2.3, 1, "#0e1919")
          }
          previous = layer
        }
      } else if (motif === "evaluate") {
        for (let i = 0; i < 5; i++) {
          const y = 52 - 26 * i
          path(
            [
              [-104, y],
              [104, y],
            ],
            0.18,
          )
        }
        path(
          [
            [-104, 52],
            [104, -52],
          ],
          0.75,
          1.4,
        )
        for (let i = 0; i < 92; i++) {
          const x = 2 * i - 91
          const p: Point = [x, -x / 2 + 13 * sin(i * 2.3) + 11 * cos(i * 0.93)]
          dot(p, 5, 0.08)
          dot(p, 1.9, 0.9)
        }
      } else if (motif === "surface") {
        function project(u: number, v: number): Point {
          const r = u * u + v * v
          return [
            (u - v) * 63,
            (u + v) * 30 + 8 - 68 * Math.exp(-r * 5.6) + 17 * sin(r * 4) * Math.exp(-r),
          ]
        }
        for (let i = 0; i <= 26; i++) {
          const v = i / 13 - 1
          path(
            curve(t => project(2 * t - 1, v)),
            0.67 - 0.39 * v * v,
          )
          path(
            curve(t => project(v, 2 * t - 1)),
            0.82 - 0.44 * v * v,
          )
          if (i % 3 === 1) for (let j = 1; j < 26; j += 3) dot(project(v, j / 13 - 1), 1.35, 0.86)
        }
      } else if (motif === "cell") {
        ctx.rotate(-0.25)
        for (let i = 0; i < 36; i++) {
          const f = i / 35
          path(
            curve(t => {
              const a = t * 2 * PI
              const r =
                1 + 0.08 * sin(3 * a + 3 * f) + 0.09 * cos(2 * a - f) + 0.035 * cos(6 * a - 4 * f)
              return [cos(a) * (88 - 65 * f) * r - 13 * f, sin(a) * (66 - 46 * f) * r]
            }),
            i % 9 === 0 ? 0.95 : 0.28 + 0.2 * cos(f * 7),
          )
        }
        for (let i = 0; i < 250; i++) {
          const a = i * 2.4
          const r = Math.sqrt(i / 250)
          dot([-13 + 20 * r * cos(a), 16 * r * sin(a)], 0.9, 0.4 + 0.5 * r)
        }
        for (let i = 0; i < 11; i++) {
          const a = (i * 2 * PI) / 11
          const p: Point = [64 * cos(a), 40 * sin(a)]
          dot(p, 5.8, 0.09)
          dot(p, 1.8, 0.95)
        }
      } else if (motif === "standards") {
        for (let i = 3; i >= 0; i--) {
          const y = 14 * i - 21
          path(
            [
              [-90, y],
              [0, y - 44],
              [90, y],
              [0, y + 44],
              [-90, y],
            ],
            1 - i * 0.18,
            1.4,
            "#101a25",
          )
          dot([0, y + 44], 2.8)
        }
        for (let i = 0; i < 5; i++) {
          const x = 9 * i - 52
          const y = 4.4 * i - 21
          const length = i === 4 ? 25 : 55
          path(
            [
              [x, y],
              [x + length, y - length * 0.49],
            ],
            0.88,
            2,
          )
        }
      } else if (motif === "tree") {
        const wide = width > height * 2.6
        const span = node.width / scale
        const clusters = wide ? 5 : 1
        const center = (i: number): Point => [
          (i - (clusters - 1) / 2) * span * 0.188,
          i % 2 ? -17 : 0,
        ]
        for (let i = 0; i < clusters; i++) {
          const [x, y] = center(i)
          const size = i === Math.floor(clusters / 2) ? 1 : i % 2 ? 0.58 : 0.38
          if (i) path([center(i - 1), [x, y]], 0.46, 1.15)
          for (let spoke = 0; spoke < 6; spoke++) {
            const a = (spoke * PI) / 3 + (i % 2 ? 0.45 : 0.15)
            const dx = size * (wide ? Math.min(83, span * 0.14) : 115)
            const joint: Point = [x + 0.45 * dx * cos(a), y + 33 * size * sin(a)]
            path([[x, y], joint], 0.73, 1.2)
            for (let branch = -1; branch <= 1; branch++) {
              const b = a + branch * 0.32
              const r = branch ? 0.75 : 1
              const tip: Point = [x + r * dx * cos(b), y + r * 74 * size * sin(b)]
              path([joint, tip], 0.65, 1)
              dot(tip, 1 + size * 1.6)
              dot(tip, 5 * size, 0.16)
            }
            dot(joint, 10 * size, 0.09)
            dot(joint, 1.5 + 3 * size)
          }
          dot([x, y], 19 * size, 0.1)
          dot([x, y], 10 * size, 0.23)
          dot([x, y], 2 + 4.5 * size)
        }
      } else if (motif === "orbit") {
        ctx.rotate(-0.3)
        for (let i = 0; i < 67; i++) {
          const angle = (i / 67) * 2 * PI
          const p = curve(t => {
            const a = 2 * PI * t
            const r = 72 + 24 * cos(a - 2 * angle)
            return [cos(angle) * r, 0.46 * sin(angle) * r + 20 * sin(a) + 16 * sin(2 * angle)]
          })
          path(p, 0.31 + 0.22 * (1 + sin(angle)), 0.95)
          if (i % 3 === 0) dot(p[0]!, 1.45)
        }
      } else if (motif === "carbon") {
        const atoms = new Map<string, Point>()
        const bonds = new Set<string>()
        const key = (pt: Point) => pt.map(Math.round).join(",")
        for (const [x, y] of [
          [-47, -22],
          [-47, 22],
          [0, 0],
          [47, -22],
          [47, 22],
        ] as Point[]) {
          const ring = Array.from(
            { length: 6 },
            (_, i): Point => [x + 31.33 * cos((i * PI) / 3), y + 25.4 * sin((i * PI) / 3)],
          )
          ring.forEach((pt, i) => {
            const next = ring[(i + 1) % 6]!
            const edge = [key(pt), key(next)].sort().join("/")
            if (!bonds.has(edge)) path([pt, next], 0.72, 1.1)
            bonds.add(edge)
            atoms.set(key(pt), pt)
          })
        }
        for (const [x, y] of atoms.values()) {
          const pt: Point = [x, y]
          if (Math.abs(x) > 73 || Math.abs(y) > 40) {
            const outer: Point = [x * 1.35, y * 1.42]
            path([pt, outer], 0.46, 1)
            dot(outer, 1.65)
          }
          dot(pt, 7.3, 0.14)
          dot(pt, 3.4)
          dot([x - 0.6, y - 0.85], 1.2, 0.85, "#fff")
        }
      } else {
        for (let i = 0; i < 3; i++) {
          const pos = (x: number, y: number): Point => [(x - y) * 46, (x + y) * 23 + 24 - i * 24]
          const corners = [pos(-1, -1), pos(1, -1), pos(1, 1), pos(-1, 1)]
          for (let k = 0; k < 4; k++) {
            const p = corners[k]!
            if (i > 0) path([p, [p[0], p[1] + 24]], 0.45)
            dot(p, 2.5)
          }
          path([...corners, corners[0]!], 0.52 + i * 0.22, 1.3, "#101820")
          for (let j = -4; j <= 4; j++) {
            const d = j / 5
            path([pos(d, -1), pos(d, 1)], 0.38)
            path([pos(-1, d), pos(1, d)], 0.38)
            if (j % 2 === 0) for (let k = -4; k <= 4; k += 2) dot(pos(d, k / 5), 1.5, 0.84)
          }
        }
      }
    }
    const observer = new ResizeObserver(paint)
    observer.observe(node)
    return () => observer.disconnect()
  }, [motif])
  return (
    <canvas ref={ref} className={motif === "wave" ? "helix" : "section-art"} aria-hidden="true" />
  )
}
