import { useState } from "react"
import { type Plans, type Run, type Summary, useRequest } from "../client"
import { Icon } from "../components/Icon"
import { ComponentSearch } from "../components/ComponentSearch"
import { colorAt } from "../visualization/colors"
import { FunctionCurve } from "../visualization/FunctionCurve"
import { sampleInputs } from "../visualization/scale"

type Props = {
  width: number
  plans: Plans
  items: Summary[]
  onChange: (items: Summary[]) => void
}

function comparisonRequest(plans: Plans, items: Summary[], values: number[]) {
  if (items.length === 1) {
    for (const [key, plan] of Object.entries(plans.comparison)) {
      const [source, output] = plan.outputs
      const graph = plans.composition[plan.graph]
      const node = graph?.nodes.find(n => n.identifier === output)
      if (source === "input" && node?.input === source && node.operator === items[0]!.identifier) {
        return {
          path: "laboratory/comparison/" + key,
          body: { values },
          outputs: [node.identifier],
        }
      }
    }
  }

  const nodes = items.map((item, index) => ({
    identifier: "item_" + index,
    operator: item.identifier,
    input: "input",
  }))
  return {
    path: "laboratory/execute",
    body: { graph: { name: "Comparison", nodes }, values },
    outputs: nodes.map(node => node.identifier),
  }
}

export function Compare({ width, plans, items, onChange }: Props) {
  const [selecting, select] = useState(false)
  const [reference, showReference] = useState(true)
  const inputs = items.length
    ? sampleInputs(
        width,
        plans.limits.max_values,
        items.flatMap(item => item.breakpoints),
      )
    : []
  const request = comparisonRequest(plans, items, inputs)
  const { data, error } = useRequest<Run>(inputs.length ? request.path : null, request.body)
  const plots = data
    ? items.map((item, i) => ({
        name: item.display_name,
        color: colorAt(i),
        values: data.traces[request.outputs[i]!]!,
        formula: item.formula ?? `y = ${item.display_name}(x)`,
      }))
    : []
  if (reference && plots.length) {
    plots.unshift({ name: "Input", color: "#b8c1cf", formula: "y = x", values: inputs })
  }
  return (
    <>
      <div className="workspace-actions row spread wrap">
        <label className="reference">
          <input type="checkbox" checked={reference} onChange={() => showReference(!reference)} />
          Show input
        </label>
        <button className="primary" onClick={() => select(true)}>
          <Icon name="layers" />
          Select
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!items.length && (
        <p role="status">Select a component to compare its output with the input.</p>
      )}
      {plots.length > 0 && <FunctionCurve inputs={inputs} plots={plots} />}
      {selecting && (
        <ComponentSearch
          title="Select"
          selected={items}
          maxSelection={plans.limits.max_nodes}
          onClose={() => select(false)}
          onApply={next => {
            onChange(next)
            select(false)
          }}
        />
      )}
    </>
  )
}
