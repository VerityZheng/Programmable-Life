import { useMemo } from "react"
import type { Node, Summary } from "../client"
import { Icon } from "../components/Icon"
import { colorAt } from "../visualization/colors"
import { type Extent, linearScale } from "../visualization/scale"
import type { useComposition } from "./useComposition"

type SignalProps = {
  inputs: number[]
  outputs: number[]
  sample: number
  range: Extent
  color: string
}

function Signal({ inputs, outputs, sample, range, color }: SignalProps) {
  const { x, y, points } = useMemo(() => {
    const x = linearScale(range, 8, 152)
    const y = linearScale(range, 92, 12)
    const points = outputs.map((value, i) => x(inputs[i]!) + "," + y(value)).join(" ")
    return { x, y, points }
  }, [inputs, outputs, range])
  return (
    <svg className="signal" viewBox="0 0 160 104" aria-hidden="true">
      <path d={`M8 ${y(0)}H152 M${x(0)} 10V94`} stroke="#ffffff66" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" />
      <circle cx={x(inputs[sample]!)} cy={y(outputs[sample]!)} r="4" fill={color} stroke="#000" />
    </svg>
  )
}

type Props = {
  editor: ReturnType<typeof useComposition>
  node: Node
  item?: Summary
  position: number
  sample: number
  range: Extent
  traces?: Record<string, number[]>
}

export function NodeCard({ editor, node, item, position, sample, range, traces }: Props) {
  const inputs = traces?.[node.input]
  const outputs = traces?.[node.identifier]
  const name = item?.display_name ?? node.operator.replaceAll("_", " ")
  const color = colorAt(position)
  const number = position + 1

  return (
    <article className="node" aria-label={`${name} ${number}`}>
      <header className="row spread" draggable onDragStart={event => editor.start(event, node)}>
        <span className="row" style={{ color }}>
          <Icon name="drag" />
          {name} {number}
        </span>
        <button aria-label={`Remove node ${number}`} onClick={() => editor.remove(position)}>
          <Icon name="close" />
        </button>
      </header>
      {inputs && outputs && (
        <Signal inputs={inputs} outputs={outputs} sample={sample} range={range} color={color} />
      )}
      <div className="formula">{item?.formula ?? `y = ${name}(x)`}</div>
      <details>
        <summary>
          Inspect
          <Icon name="down" />
        </summary>
        {inputs && outputs && (
          <dl>
            <dt>Input</dt>
            <dd>{inputs[sample]!.toFixed(3)}</dd>
            <dt>Output</dt>
            <dd>{outputs[sample]!.toFixed(3)}</dd>
          </dl>
        )}
      </details>
      <footer className="row spread">
        <button
          disabled={position === 0}
          aria-label={`Move node ${number} left`}
          onClick={() => editor.move(position, position - 1)}
        >
          <Icon name="left" />
        </button>
        <button
          disabled={number === editor.nodes.length}
          aria-label={`Move node ${number} right`}
          onClick={() => editor.move(position, position + 1)}
        >
          <Icon name="right" />
        </button>
      </footer>
    </article>
  )
}
