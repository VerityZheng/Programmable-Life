import { useCallback, useEffect, useRef, useState } from "react"
import { Icon } from "../components/Icon"
import { type Plot, prepareCurve, scaleFor } from "./curve"

export function usePlotWidth() {
  const [width, setWidth] = useState(0)
  const measure = useCallback((panel: HTMLElement | null) => {
    if (!panel) return
    const observer = new ResizeObserver(() => setWidth(panel.clientWidth))
    observer.observe(panel)
    return () => observer.disconnect()
  }, [])
  return { width, measure }
}

export function FunctionCurve({ inputs, plots }: { inputs: number[]; plots: Plot[] }) {
  const panel = useRef<HTMLDivElement>(null)
  const scrub = useRef<HTMLInputElement>(null)
  const fps = useRef<HTMLOutputElement>(null)
  const phase = useRef(0.1)
  const [playing, play] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches)
  const [seed, setSeed] = useState(17)
  const [focused, focus] = useState(false)

  useEffect(() => {
    const canvases = [...panel.current!.querySelectorAll("canvas")]
    const range = scaleFor(inputs, plots)
    const timeline = scrub.current!
    const meter = fps.current!
    const layers = new Map<HTMLCanvasElement, ReturnType<typeof prepareCurve>>()
    let marker: number | null = null
    let frame = 0
    let previous = 0
    let start = 0
    let count = 0

    function render() {
      for (const layer of layers.values()) layer?.draw(phase.current, marker)
    }

    function fit(canvas: HTMLCanvasElement) {
      const plot = plots[canvases.indexOf(canvas)]!
      const layer = prepareCurve(canvas, plot, range, seed)
      layers.set(canvas, layer)
      layer?.draw(phase.current, marker)
    }

    function tick(time: number) {
      if (previous) {
        phase.current = (phase.current + Math.min(100, time - previous) / 8500) % 1
        count++
      } else {
        start = time
      }
      previous = time
      render()
      timeline.value = String(Math.round(phase.current * 1000))
      if (time - start >= 1000) {
        meter.value = Math.round((count * 1000) / (time - start)) + " fps"
        count = 0
        start = time
      }
      frame = requestAnimationFrame(tick)
    }

    function point(event: PointerEvent) {
      const layer = layers.get(event.currentTarget as HTMLCanvasElement)
      marker = layer?.position(event.offsetX) ?? null
      if (!playing) render()
    }

    function leave() {
      marker = null
      if (!playing) render()
    }

    function seek() {
      phase.current = Number(timeline.value) / 1000
      play(false)
      render()
    }

    const sizes = new ResizeObserver(entries => {
      for (const { target } of entries) {
        const canvas = target as HTMLCanvasElement
        if (layers.has(canvas)) fit(canvas)
      }
    })
    const viewport = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        const canvas = target as HTMLCanvasElement
        if (isIntersecting) fit(canvas)
        else layers.delete(canvas)
      }
    })
    for (const canvas of canvases) {
      sizes.observe(canvas)
      viewport.observe(canvas)
      canvas.addEventListener("pointermove", point)
      canvas.addEventListener("pointerleave", leave)
    }
    timeline.addEventListener("input", seek)
    if (playing) frame = requestAnimationFrame(tick)
    else meter.value = "Paused"
    return () => {
      cancelAnimationFrame(frame)
      viewport.disconnect()
      sizes.disconnect()
      timeline.removeEventListener("input", seek)
      for (const canvas of canvases) {
        canvas.removeEventListener("pointermove", point)
        canvas.removeEventListener("pointerleave", leave)
      }
    }
  }, [inputs, plots, playing, seed])

  useEffect(() => {
    if (!focused) return
    function exit(event: KeyboardEvent) {
      if (event.key === "Escape") focus(false)
    }
    window.addEventListener("keydown", exit)
    return () => window.removeEventListener("keydown", exit)
  }, [focused])

  return (
    <div className={focused ? "chart focused" : "chart"}>
      <div ref={panel} className={plots.length === 1 ? "plots solo" : "plots"}>
        {plots.map((plot, index) => (
          <figure key={index}>
            {plots.length > 1 && <h3 style={{ color: plot.color }}>{plot.name}</h3>}
            <canvas role="img" aria-label={plot.name + " curve and output distribution"} />
            <figcaption>{plot.formula}</figcaption>
          </figure>
        ))}
      </div>
      <div className="row playback">
        <button aria-label={playing ? "Pause" : "Play"} onClick={() => play(!playing)}>
          <Icon name={playing ? "pause" : "play"} />
        </button>
        <input
          ref={scrub}
          type="range"
          aria-label="Playback position"
          defaultValue={100}
          min={0}
          max={1000}
        />
        <output ref={fps} aria-live="off">
          — fps
        </output>
        <button title="Resample" aria-label="Resample" onClick={() => setSeed(seed + 1)}>
          <Icon name="shuffle" />
        </button>
        <button
          title="Focus"
          aria-label={focused ? "Exit focus" : "Focus"}
          onClick={() => focus(!focused)}
        >
          <Icon name={focused ? "collapse" : "expand"} />
        </button>
      </div>
    </div>
  )
}
