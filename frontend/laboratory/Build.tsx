import { useMemo, useState } from "react"
import { type Run, useRequest } from "../client"
import { ComponentSearch } from "../components/ComponentSearch"
import { Icon } from "../components/Icon"
import { extent, sampleInputs } from "../visualization/scale"
import { NodeCard } from "./NodeCard"
import { type BuildProps, useComposition } from "./useComposition"

function Edge({ active }: { active: boolean }) {
  return (
    <div className={active ? "edge target" : "edge"}>
      <Icon name="right" />
    </div>
  )
}

export function Build({ width, ...props }: BuildProps & { width: number }) {
  const editor = useComposition(props)
  const { nodes, components, full } = editor
  const [selecting, select] = useState(false)
  const [position, setPosition] = useState(0.25)
  const entries = new Map(components.map(item => [item.identifier, item]))
  const first = nodes[0] && entries.get(nodes[0].operator)
  const limit = props.plans.limits.max_values
  const inputs = useMemo(
    () => (nodes.length ? sampleInputs(width, limit, first?.breakpoints) : []),
    [width, limit, first, nodes.length],
  )
  const sample = Math.round(position * (inputs.length - 1))
  const run = useRequest<Run>(nodes.length && inputs.length ? "laboratory/execute" : null, {
    graph: { name: "Working graph", nodes },
    values: inputs,
  })
  const traces = run.data?.traces
  const range = useMemo(() => extent(...Object.values(traces ?? {})), [traces])
  const error = editor.error ?? run.error

  if (nodes.length && !inputs.length) {
    if (error) return <p role="alert">{error}</p>
    return (
      <p role="status">{editor.loading ? "Loading components…" : "No sampling range available."}</p>
    )
  }

  return (
    <div className="builder" onDragEnd={editor.finish}>
      <div className="workspace-actions row spread wrap">
        <div className="row wrap shelf">
          <span className="caption">Library</span>
          {components.map(item => (
            <button
              className="source"
              key={item.identifier}
              draggable={!full}
              disabled={full}
              aria-label={`Add ${item.display_name}`}
              onDragStart={event => editor.start(event, item)}
              onClick={() => editor.add(item)}
            >
              <Icon name="drag" />
              {item.display_name}
              <Icon name="add" />
            </button>
          ))}
          <button onClick={() => select(true)} disabled={full} aria-label="Search components">
            <Icon name="search" />
          </button>
        </div>
        <div className="row tools">
          {nodes.length ? (
            <button onClick={editor.clear}>Clear</button>
          ) : (
            editor.loadExample && <button onClick={editor.loadExample}>Load example</button>
          )}
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <div
        className="stage"
        aria-label="Working graph"
        role="region"
        {...editor.dropZone(nodes.length)}
      >
        <div className="chain">
          {nodes.length > 0 && (
            <div className="input-pin">
              Input<b>{inputs[sample]!.toFixed(2)}</b>
            </div>
          )}
          {nodes.map((node, i) => (
            <div key={node.identifier} className="step" {...editor.dropZone(i)}>
              <Edge active={editor.target === i} />
              <NodeCard
                editor={editor}
                node={node}
                item={entries.get(node.operator)}
                position={i}
                sample={sample}
                traces={traces}
                range={range}
              />
            </div>
          ))}
          {nodes.length > 0 && <Edge active={editor.target === nodes.length} />}
          <button
            className="append"
            disabled={full}
            onClick={() => select(true)}
            aria-label="Add to Build"
          >
            <Icon name="add" />
            {!nodes.length && "Drop or select a component"}
          </button>
        </div>
      </div>
      {nodes.length > 0 && (
        <div className="row probe">
          <span>
            Input <b>x</b>
          </span>
          <input
            type="range"
            min={0}
            max={inputs.length - 1}
            aria-label="Input sample"
            value={sample}
            onChange={event => setPosition(event.target.valueAsNumber / (inputs.length - 1))}
          />
          <output>{inputs[sample]!.toFixed(2)}</output>
          <span>
            {nodes.length} / {editor.capacity} nodes
          </span>
        </div>
      )}
      {selecting && (
        <ComponentSearch
          selected={[]}
          onClose={() => select(false)}
          onApply={items => {
            editor.add(items[0]!)
            select(false)
          }}
        />
      )}
    </div>
  )
}
