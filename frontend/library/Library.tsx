import { type Entry, type Summary, useRequest } from "../client"
import { Icon } from "../components/Icon"
import { FunctionCurve, usePlotWidth } from "../visualization/FunctionCurve"
import { colorAt } from "../visualization/colors"
import { sampleInputs } from "../visualization/scale"

export function Library({
  item,
  onCompare,
}: {
  item: Summary
  onCompare: (entry: Summary) => void
}) {
  const { data: entry, error } = useRequest<Entry>("library/" + item.identifier)
  const visual = entry?.visualization === "function_curve" && entry.runnable
  const { width, measure } = usePlotWidth()
  const inputs = visual ? sampleInputs(width, entry.max_values, entry.breakpoints) : []
  const result = useRequest<number[]>(inputs.length ? "operators/" + item.identifier : null, {
    values: inputs,
  })

  if (error) return <p role="alert">{error}</p>
  if (!entry) return <p role="status">Loading entry…</p>

  return (
    <article ref={measure} className="library">
      <div className="breadcrumb" aria-label="Category">
        {entry.category.map((part, i) => (
          <span key={i}>{part.replaceAll("_", " ")}</span>
        ))}
      </div>
      <div className="title-row row spread wrap">
        <div className="heading row wrap">
          <h1>{entry.display_name}</h1>
          {entry.name !== entry.display_name && <span>{entry.name}</span>}
        </div>
        {visual && (
          <button className="primary" onClick={() => onCompare(item)}>
            Open in Laboratory <Icon name="arrow" />
          </button>
        )}
      </div>
      <p className="definition">{entry.definition}</p>
      {result.error && <p role="alert">{result.error}</p>}
      {visual && result.data && (
        <FunctionCurve
          inputs={inputs}
          plots={[
            {
              name: entry.display_name,
              formula: entry.formula ?? "",
              color: colorAt(0),
              values: result.data,
            },
          ]}
        />
      )}
      {!visual && entry.formula && <p className="formula">{entry.formula}</p>}
      <div className="metadata">
        <details>
          <summary>
            Properties
            <Icon name="down" />
          </summary>
          <dl>
            <dt>Input</dt>
            <dd>{entry.input}</dd>
            <dt>Output</dt>
            <dd>{entry.output}</dd>
            <dt>Parameters</dt>
            <dd>{entry.parameters.join(", ") || "None"}</dd>
            <dt>Hyperparameters</dt>
            <dd>{entry.hyperparameters.join(", ") || "None"}</dd>
          </dl>
          {entry.properties.map(property => (
            <p key={property}>{property}</p>
          ))}
        </details>
        <details>
          <summary>
            Ontology and references
            <Icon name="down" />
          </summary>
          {entry.ontology_source && (
            <a target="_blank" rel="noreferrer" href={entry.ontology_source.source}>
              {entry.ontology_source.name} · {entry.ontology}
              <Icon name="arrow" />
            </a>
          )}
          {entry.references.map(reference => (
            <a key={reference.url} target="_blank" rel="noreferrer" href={reference.url}>
              {reference.name}
              <Icon name="arrow" />
            </a>
          ))}
        </details>
      </div>
    </article>
  )
}
