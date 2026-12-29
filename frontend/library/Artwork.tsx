import { useEffect, useRef } from "react"

// Project a pair of helical strands onto the header. Only repaint on resize.
export function Helix() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const node = canvas.current!
    const ctx = node.getContext("2d")!
    const resize = new ResizeObserver(() => {
      const width = node.clientWidth
      const height = node.clientHeight
      if (!width || !height) return
      const ratio = Math.min(devicePixelRatio, 2)
      node.width = width * ratio
      node.height = height * ratio
      ctx.setTransform((ratio * width) / 570, 0, 0, (ratio * height) / 240, 0, 0)
      let seed = 48
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      const noise = () => random() + random() + random() - 1.5
      const dot = (x: number, y: number, r: number, color: string, alpha: number) => {
        ctx.fillStyle = color
        ctx.globalAlpha = Math.min(1, alpha)
        ctx.beginPath()
        ctx.arc(x, y, r, 0, 2 * Math.PI)
        ctx.fill()
      }
      function vertex(x: number, radius: number, angle: number) {
        const depth = Math.cos(angle)
        const base = 161 - 0.136 * x + 6 * Math.sin(x / 80)
        const vertical = Math.sin(angle) * radius
        return {
          x: x + 0.12 * vertical + 8 * depth,
          y: base + vertical,
          light: 0.63 + 0.35 * depth,
        }
      }
      const phase = (x: number) => ((x - 28) * Math.PI) / 145
      for (let i = 0; i < 680; i++)
        dot(random() * 570, random() * 240, 0.2 + random() * 0.9, "#b4d2d7", 0.04 + random() * 0.25)
      for (let x = 0; x < 600; x += 13) {
        const a = vertex(x, 55, phase(x)),
          b = vertex(x, 55, phase(x) + Math.PI)
        const length = Math.hypot(b.x - a.x, b.y - a.y)
        for (let i = 0; i < length; i += 3.9) {
          const t = i / length
          dot(
            a.x * (1 - t) + b.x * t,
            a.y * (1 - t) + b.y * t,
            0.98,
            "#d3e6ea",
            0.24 + 0.46 * Math.abs(Math.sin(phase(x))),
          )
        }
      }
      for (const front of [false, true]) {
        for (let side = 0; side < 2; side++) {
          const color = side === 0 ? "#67efd1" : "#ff91a7"
          for (let i = 0; i < 7300; i++) {
            const x = random() * 600 - 12
            const angle = phase(x) + side * Math.PI
            if (Math.cos(angle) > 0 !== front) continue
            const loose = random() < 0.24
            const range = loose ? 34 : 10
            const p = vertex(x, 64 + noise() * range, angle + noise() * (loose ? 0.55 : 0.16))
            dot(
              p.x + noise() * range * 0.4,
              p.y + noise() * range * 0.32,
              (0.45 + random() * 0.9) * (0.6 + 0.55 * p.light),
              color,
              p.light * (0.28 + 0.79 * random()) * (loose ? 0.55 : 1),
            )
          }
        }
      }
    })
    resize.observe(node)
    return () => resize.disconnect()
  }, [])
  return <canvas className="helix" aria-hidden="true" ref={canvas} />
}

export function MiniCurve() {
  return (
    <svg className="mini-curve" viewBox="0 0 208 110" aria-hidden="true">
      <defs>
        <pattern id="dots" patternUnits="userSpaceOnUse" width="11" height="11">
          <circle cx="1" cy="1" r=".8" fill="#44464d" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="206" height="108" fill="url(#dots)" />
      <path d="M100 4v100M8 78h192" stroke="#e8eaf0" opacity=".7" />
      <path d="M97 8l3-4 3 4M196 75l4 3-4 3" fill="none" stroke="#e8eaf0" />
      <path
        d="M12 78h88l78-65"
        fill="none"
        stroke="var(--rose)"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="100" cy="78" r="4" fill="var(--rose)" />
      <circle cx="100" cy="78" r="9" fill="var(--rose)" opacity=".15" />
    </svg>
  )
}
