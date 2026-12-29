import { type Entry, type Summary, useRequest } from "../client"
import { Icon } from "../components/Icon"
import { FunctionCurve, usePlotWidth } from "../visualization/FunctionCurve"
import { colorAt } from "../visualization/colors"
import { sampleInputs } from "../visualization/scale"
import {
  isSource,
  linkFor,
  repo,
  shortName,
  type EntryCard,
  type Item,
  type Source,
} from "./catalog"
import { CopyAddress, Crumbs, Link } from "./navigation"

function External({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <Icon name="arrow" />
    </a>
  )
}

export function Ontology({ item, items }: { item: Source; items: Item[] }) {
  const linked = items.filter(
    value => !isSource(value) && value.ontology?.startsWith(item.prefix + ":"),
  )
  return (
    <article className="library detail ontology">
      <Crumbs category={item.category.join("/")} />
      <div className="title-row row spread wrap">
        <h1>
          {item.name} <span className="short-name">{shortName(item)}</span>
        </h1>
        <CopyAddress />
      </div>
      {item.definition && <p className="definition">{item.definition}</p>}
      <div className="source-links">
        <External href={item.source}>Ontology repository</External>
        <External href={item.vocabulary}>Vocabulary file</External>
      </div>
      {linked.length > 0 && (
        <div className="related">
          <h2>{linked.length === 1 ? "Linked entry" : "Linked entries"}</h2>
          {linked.map(entry => (
            <p key={linkFor(entry)}>
              <Link href={linkFor(entry)}>
                {entry.name}
                {entry.name !== shortName(entry) && " (" + shortName(entry) + ")"}{" "}
                <Icon name="right" />
              </Link>
            </p>
          ))}
        </div>
      )}
    </article>
  )
}

export function Library({
  item,
  onCompare,
}: {
  item: EntryCard
  onCompare: (entry: Summary) => void
}) {
  const { data: entry, error } = useRequest<Entry>("library/" + item.identifier)
  const visual = entry?.visualization === "function_curve" && entry.runnable
  const { width, measure } = usePlotWidth()
  const inputs = visual ? sampleInputs(width, entry.max_values, entry.breakpoints) : []
  const result = useRequest<number[]>(inputs.length ? "operators/" + item.identifier : null, {
    values: inputs,
  })
  const folder = item.category.join("/")
  const record = repo + "/blob/main/library/" + folder + "/" + item.identifier + ".json"

  return (
    <article ref={measure} className="library detail">
      <Crumbs category={folder} />
      <div className="title-row row spread wrap">
        <h1>
          {item.name}{" "}
          {item.display_name !== item.name && (
            <span className="short-name">{item.display_name}</span>
          )}
        </h1>
        <div className="row wrap">
          <CopyAddress />
          {visual && (
            <button className="primary" onClick={() => onCompare(item)}>
              Open in Laboratory <Icon name="right" />
            </button>
          )}
        </div>
      </div>
      <p className="definition">{item.definition}</p>
      {error && <p role="alert">{error}</p>}
      {result.error && <p role="alert">{result.error}</p>}
      {visual && result.data && (
        <FunctionCurve
          inputs={inputs}
          plots={[
            {
              name: item.display_name,
              formula: item.formula ?? "",
              color: colorAt(0),
              values: result.data,
            },
          ]}
        />
      )}
      {entry && !visual && entry.formula && <p className="formula">{entry.formula}</p>}
      {entry && (
        <div className="metadata">
          <details open>
            <summary>
              Properties
              <Icon name="down" />
            </summary>
            <dl>
              <dt>Full name</dt>
              <dd>{entry.name}</dd>
              {entry.display_name !== entry.name && (
                <>
                  <dt>Abbreviation</dt>
                  <dd>{entry.display_name}</dd>
                </>
              )}
              {item.aliases.length > 0 && (
                <>
                  <dt>Aliases</dt>
                  <dd>{item.aliases.join(", ")}</dd>
                </>
              )}
              {entry.input && (
                <>
                  <dt>Input</dt>
                  <dd>{entry.input}</dd>
                </>
              )}
              {entry.output && (
                <>
                  <dt>Output</dt>
                  <dd>{entry.output}</dd>
                </>
              )}
              <dt>Parameters</dt>
              <dd>{entry.parameters.join(", ") || "None"}</dd>
              <dt>Hyperparameters</dt>
              <dd>{entry.hyperparameters.join(", ") || "None"}</dd>
            </dl>
            {entry.properties.map(property => (
              <p key={property}>{property}</p>
            ))}
          </details>
          <details open>
            <summary>
              Sources and code
              <Icon name="down" />
            </summary>
            {entry.ontology_source && (
              <Link href={"/library/sources/" + entry.ontology_source.prefix}>
                {entry.ontology_source.name} · {entry.ontology}
                <Icon name="right" />
              </Link>
            )}
            {entry.references.map(reference => (
              <External key={reference.url} href={reference.url}>
                {reference.name}
              </External>
            ))}
            <External href={record}>Library record · JSON</External>
            {entry.runnable && (
              <External href={repo + "/blob/main/backend/rust/src/" + item.identifier + ".rs"}>
                Operator implementation · Rust
              </External>
            )}
          </details>
        </div>
      )}
    </article>
  )
}
