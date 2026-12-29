import { type Entry, type ResourceCost, useRequest } from "../client"
import { Icon } from "../components/Icon"
import { silicon } from "../components/Sections"
import { FunctionCurve, usePlotWidth } from "../visualization/FunctionCurve"
import { colorAt } from "../visualization/colors"
import { sampleInputs } from "../visualization/scale"
import {
  categoryUrl,
  heading,
  isSource,
  isStandard,
  linkFor,
  repo,
  shortName,
  sourceId,
  type Catalog,
  type EntryCard,
  type Item,
  type Source,
} from "./catalog"
import { CopyAddress, Crumbs, go, Link } from "./navigation"

export function EntryName({ item }: { item: Item }) {
  const short = shortName(item)
  if (short === item.name) return item.name
  return (
    <>
      {item.name}{" "}
      <span className="short-name" translate="no">
        {short}
      </span>
    </>
  )
}

export function External({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <Icon name="arrow" />
    </a>
  )
}

export function SourcePage({
  item,
  catalog,
  clause,
}: {
  item: Source
  catalog: Catalog
  clause: string | null
}) {
  const standard = isStandard(item)
  const id = sourceId(item)
  const categories = Object.entries(catalog.categories).filter(([, value]) =>
    standard
      ? value.reference.source === id && (!clause || value.reference.locator === clause)
      : value.ontology.startsWith(id + ":") || value.reference.source === id,
  )
  const linked = catalog.items.filter(
    value => !standard && !isSource(value) && value.ontology?.startsWith(id + ":"),
  )
  return (
    <article className={"library detail " + (standard ? "standard" : "ontology")}>
      <Crumbs category={item.category.join("/")} />
      <div className="title-row row spread wrap">
        <h1>
          <EntryName item={item} />
        </h1>
        <CopyAddress />
      </div>
      {item.definition && <p className="definition">{item.definition}</p>}
      <div className="source-links">
        {standard ? (
          Object.entries(item.publishers).map(([name, url]) => (
            <External key={name} href={url}>
              {name}
            </External>
          ))
        ) : (
          <>
            <External href={item.source}>Ontology repository</External>
            {Object.entries(item.files).map(([format, url]) => (
              <External key={format} href={url}>{`Ontology file (${format})`}</External>
            ))}
          </>
        )}
      </div>
      {categories.length > 0 && (
        <div className="related">
          <h2>{standard ? "Cited terms" : "Linked categories"}</h2>
          {categories.map(([path, category]) => (
            <div key={path}>
              {standard && (
                <>
                  <External href={category.reference.url}>
                    {`${category.reference.locator} · ${category.reference.name}`}
                  </External>
                  <p className="definition">{category.definition}</p>
                </>
              )}
              <Link href={categoryUrl(path)}>
                {heading(path)} <Icon name="right" />
              </Link>
            </div>
          ))}
        </div>
      )}
      {standard && clause && !categories.length && (
        <p role="status">No cited term matches this clause.</p>
      )}
      {standard &&
        clause &&
        Object.values(catalog.categories).some(
          value => value.reference.source === id && value.reference.locator !== clause,
        ) && (
          <Link href={linkFor(item)}>
            View all cited terms <Icon name="right" />
          </Link>
        )}
      {linked.length > 0 && (
        <div className="related">
          <h2>Linked entries</h2>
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

function ResourceDetails({ cost, runnable }: { cost: ResourceCost; runnable: boolean }) {
  const metrics = [
    ["comparisons", "Comparisons"],
    ["multiply_accumulates", "Multiply–accumulate operations"],
    ["read_bytes", "Bytes read"],
    ["write_bytes", "Bytes written"],
    ["logical_traffic_bytes", "Total bytes transferred"],
  ] as const
  return (
    <details className="resource-cost" open>
      <summary>
        Estimated resource cost
        <Icon name="down" />
      </summary>
      <div className="cost-layout">
        <div>
          <p>{cost.scope}</p>
          <dl>
            {Object.entries(cost.symbols).map(([symbol, label]) => (
              <div key={symbol}>
                <dt>{symbol}</dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
          {cost.backward && <p>{cost.backward.rule}</p>}
        </div>
        <table aria-label="Estimated resource cost per pass">
          <thead>
            <tr>
              <th scope="col">Per pass</th>
              <th scope="col">Forward</th>
              {cost.backward && <th scope="col">Backward</th>}
            </tr>
          </thead>
          <tbody>
            {metrics.map(([key, label]) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                <td>{cost.forward[key]}</td>
                {cost.backward && <td>{cost.backward[key]}</td>}
              </tr>
            ))}
            <tr>
              <th scope="row">Sequential time</th>
              <td colSpan={cost.backward ? 2 : 1}>{cost.time_complexity}</td>
            </tr>
            <tr>
              <th scope="row">Auxiliary space</th>
              <td colSpan={cost.backward ? 2 : 1}>{cost.auxiliary_space_complexity}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="cost-note">
        Byte counts describe logical reads and writes. Peak memory depends on buffer lifetimes.
        Auxiliary space excludes inputs, outputs, and saved tensors.
        {runnable && cost.backward && " The interactive plot runs only the forward pass."}
      </p>
    </details>
  )
}

export function Library({ item }: { item: EntryCard }) {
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
          <EntryName item={item} />
        </h1>
        <div className="row wrap">
          <CopyAddress />
          {visual && (
            <button
              className="primary"
              onClick={() => go(silicon + "?component=" + item.identifier)}
            >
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
          {entry.resource_cost && (
            <ResourceDetails cost={entry.resource_cost} runnable={!!visual} />
          )}
        </div>
      )}
    </article>
  )
}
