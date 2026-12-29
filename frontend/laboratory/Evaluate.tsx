import { useState } from "react"
import { type Plans, type Run, useRequest } from "../client"
import { Icon } from "../components/Icon"
import { colorAt } from "../visualization/colors"

const decimal = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i

export function Evaluate({ plans }: { plans: Plans }) {
  const [name, choose] = useState(Object.keys(plans.evaluation)[0])
  const [text, change] = useState("-2, -1, 0, 1, 2")
  const plan = name && plans.evaluation[name]
  const fields = text.split(",").map(field => field.trim())
  const values = fields.map(Number)
  const maximum = plans.limits.max_values
  const valid =
    fields.length <= maximum &&
    fields.every(field => decimal.test(field)) &&
    values.every(Number.isFinite)
  const { data, error } = useRequest<Run>(
    valid && plan ? "laboratory/evaluation/" + name : null,
    { values },
    150,
  )
  if (!plan) return <p role="status">No evaluation plans available.</p>
  const graph = plans.composition[plan.graph]!
  const result = data?.evaluation

  return (
    <div className="evaluation">
      <div className="workspace-actions row spread wrap">
        <select aria-label="Evaluation plan" value={name} onChange={e => choose(e.target.value)}>
          {Object.entries(plans.evaluation).map(([key, item]) => (
            <option key={key} value={key}>
              {item.name}
            </option>
          ))}
        </select>
        <span className="caption">Saved composition · {graph.name}</span>
      </div>
      <label className="sample">
        Input values
        <input
          value={text}
          onChange={e => change(e.target.value)}
          aria-invalid={!valid}
          placeholder="Comma-separated numbers"
          spellCheck="false"
        />
      </label>
      {!valid && (
        <p role="alert">
          Enter 1 to {maximum.toLocaleString("en-US")} finite numbers separated by commas.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <div className="row spread wrap verdict">
            <strong role="status" className={result.passed ? "passed" : "failed"}>
              <Icon name={result.passed ? "check" : "close"} />
              {result.passed ? "Passed" : "Failed"}
            </strong>
            <span>
              {result.metric.replaceAll("_", " ")} <b>{result.value}</b>
            </span>
            <span>
              Tolerance <b>{result.tolerance}</b>
            </span>
          </div>
          <div className="table-frame">
            <table>
              <thead>
                <tr>
                  <th>Input</th>
                  {plan.outputs.map((id, i) => (
                    <th key={id} style={{ color: colorAt(i) }}>
                      {id.replaceAll("_", " ")} output
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {values.map((value, i) => (
                  <tr key={i}>
                    <td>{value}</td>
                    {plan.outputs.map(id => (
                      <td key={id}>{data.traces[id]![i]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
