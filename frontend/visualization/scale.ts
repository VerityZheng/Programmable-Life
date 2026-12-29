export type Extent = { low: number; high: number }

export const plotArea = { left: 0.045, right: 0.59 }
const pixelsPerUnit = 96

// A shared viewport keeps sampling independent of the number of comparison panels.
export function sampleInputs(width: number, limit: number, breakpoints: number[] = []) {
  if (!width) return []
  const halfWidth = (width * (plotArea.right - plotArea.left)) / 2
  const anchors = new Set([0, ...breakpoints])
  const radius = Math.max(Math.ceil(halfWidth / pixelsPerUnit), ...Array.from(anchors, Math.abs))
  const budget = Math.floor((limit - anchors.size) / 2)
  if (budget < 1) return []
  const steps = Math.min(budget, 2 * Math.ceil(halfWidth / 2))
  for (let i = 1; i <= steps; i++) {
    const x = radius * (i / steps)
    anchors.add(-x)
    anchors.add(x)
  }
  return [...anchors].sort((a, b) => a - b)
}

// Extra breakpoints can make the grid uneven. Snap by value, not by array position.
export function nearestSample(inputs: number[], fraction: number) {
  let left = 0
  let right = inputs.length - 1
  const target = inputs[left]! + fraction * (inputs[right]! - inputs[left]!)
  while (right - left > 1) {
    const middle = Math.floor((left + right) / 2)
    if (inputs[middle]! < target) left = middle
    else right = middle
  }
  return target - inputs[left]! < inputs[right]! - target ? left : right
}

export function extent(...series: number[][]): Extent {
  const low = Math.min(0, ...series.map(values => Math.min(...values)))
  const high = Math.max(0, ...series.map(values => Math.max(...values)))
  // Keep both axes visible when all samples lie on one side of zero.
  const margin = (high - low) / 4 || 1
  return { low: low || -margin, high: high || margin }
}

export function linearScale({ low, high }: Extent, start: number, end: number) {
  return (value: number) => start + ((value - low) / (high - low)) * (end - start)
}

export function ticks({ low, high }: Extent) {
  const spacing = (high - low) / 8
  const unit = 10 ** Math.floor(Math.log10(spacing))
  const step = [1, 2, 5, 10].find(factor => factor * unit >= spacing)! * unit
  const first = Math.ceil(low / step)
  const last = Math.floor(high / step)
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step).filter(
    value => value !== 0,
  )
}
