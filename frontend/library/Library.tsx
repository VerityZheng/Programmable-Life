import type { ReactNode } from "react"
import { type Entry, useRequest } from "../client"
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
import { Backlinks, type EntryLinks, useEntryLinks } from "./EntryLinks"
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

export function QuotedDefinition({ text, children }: { text: ReactNode; children: ReactNode }) {
  return (
    <p className="definition quoted">
      “{text}”{" "}
      <small>
        Quoted from <span translate="no">{children}</span>.
      </small>
    </p>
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
  const matches = (ref: { source: string; locator: string }) =>
    ref.source === id && (!clause || ref.locator === clause)
  const categories = Object.entries(catalog.categories).filter(([, value]) =>
    standard
      ? matches(value.reference)
      : value.ontology.startsWith(id + ":") || value.reference.source === id,
  )
  const linked = catalog.items.flatMap(entry => {
    if (isSource(entry)) return []
    const citations = standard
      ? (catalog.cost_citations[entry.identifier]?.filter(matches) ?? [])
      : []
    if (standard ? !citations.length : !entry.ontology?.startsWith(id + ":")) return []
    return [{ entry, citations }]
  })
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
              {standard && <span translate="no">{category.reference.locator} · </span>}
              <Link href={categoryUrl(path)}>
                {standard ? category.reference.name : heading(path)} <Icon name="right" />
              </Link>
              {standard && <p className="definition">{category.definition}</p>}
            </div>
          ))}
        </div>
      )}
      {standard && clause && !categories.length && !linked.length && (
        <p role="status">No citation matches this clause.</p>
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
          {linked.map(({ entry, citations }) => (
            <p key={linkFor(entry)}>
              {citations.map(ref => (
                <span key={ref.url} translate="no">
                  {ref.locator} ·{" "}
                </span>
              ))}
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

function ResourceDetails({
  entry,
  catalog,
  links,
}: {
  entry: Entry
  catalog: Catalog
  links: EntryLinks
}) {
  const cost = entry.resource_cost
  if (!cost) return null
  const metrics = [
    ["comparisons", "Comparisons"],
    ["multiply_accumulates", "Multiply–accumulate operations"],
    ["read_bytes", "Bytes read"],
    ["write_bytes", "Bytes written"],
    ["logical_traffic_bytes", "Logical traffic (bytes)"],
  ] as const
  return (
    <details className="resource-cost">
      <summary>
        Estimated resource cost
        <Icon name="down" />
      </summary>
      <div className="cost-layout">
        <div>
          <p>{links.text("resource_cost.scope", cost.scope)}</p>
          <dl>
            {Object.entries(cost.symbols).map(([symbol, label]) => (
              <div key={symbol}>
                <dt>{symbol}</dt>
                <dd>{links.text("resource_cost.symbols." + symbol, label)}</dd>
              </div>
            ))}
          </dl>
          {catalog.cost_citations[entry.identifier]?.map(ref => {
            const standard = catalog.items.find(
              item => isStandard(item) && item.identifier === ref.source,
            )
            if (!standard) return null
            return (
              <div className="references" key={ref.url}>
                <span>{ref.name}</span>
                <Link href={linkFor(standard)} translate="no">
                  {shortName(standard)} <Icon name="right" />
                </Link>
                <External href={ref.url}>{ref.locator}</External>
              </div>
            )
          })}
          {cost.backward && (
            <div className="backward-rule">
              Backward pass
              <div translate="no">{cost.backward.rule}</div>
            </div>
          )}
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
                <td translate="no">{cost.forward[key]}</td>
                {cost.backward && <td translate="no">{cost.backward[key]}</td>}
              </tr>
            ))}
            <tr>
              <th scope="row">Sequential time</th>
              <td translate="no" colSpan={cost.backward ? 2 : 1}>
                {cost.time_complexity}
              </td>
            </tr>
            <tr>
              <th scope="row">Auxiliary space</th>
              <td translate="no" colSpan={cost.backward ? 2 : 1}>
                {cost.auxiliary_space_complexity}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  )
}

function EntryDetails({
  entry,
  record,
  catalog,
  links,
}: {
  entry: Entry
  record: string
  catalog: Catalog
  links: EntryLinks
}) {
  return (
    <div className="metadata">
      <dl className="specifications">
        {entry.input && (
          <div>
            <dt>Input</dt>
            <dd>{links.text("input", entry.input)}</dd>
          </div>
        )}
        {entry.output && (
          <div>
            <dt>Output</dt>
            <dd>{links.text("output", entry.output)}</dd>
          </div>
        )}
        <div>
          <dt>Parameters</dt>
          <dd>{links.list("parameters", entry.parameters)}</dd>
        </div>
        <div>
          <dt>Hyperparameters</dt>
          <dd>{links.list("hyperparameters", entry.hyperparameters)}</dd>
        </div>
      </dl>
      {entry.properties.length > 0 && (
        <details>
          <summary>
            Mathematical properties <Icon name="down" />
          </summary>
          {entry.properties.map((property, i) => (
            <p key={i}>{links.text("properties." + i, property)}</p>
          ))}
        </details>
      )}
      <ResourceDetails entry={entry} catalog={catalog} links={links} />
      <Backlinks entries={links.referencedBy} />
      <details>
        <summary>
          Record and code <Icon name="down" />
        </summary>
        <div className="row wrap entry-files">
          <External href={record}>Library record · JSON</External>
          {entry.runnable && (
            <External href={repo + "/blob/main/backend/rust/src/" + entry.identifier + ".rs"}>
              Operator implementation · Rust
            </External>
          )}
        </div>
      </details>
    </div>
  )
}

export function Library({ item, catalog }: { item: EntryCard; catalog: Catalog }) {
  const { data: entry, error } = useRequest<Entry>("library/" + item.identifier)
  const visual = entry?.visualization === "function_curve" && entry.runnable
  const { width, measure } = usePlotWidth()
  const inputs = visual ? sampleInputs(width, entry.max_values, entry.breakpoints) : []
  const result = useRequest<number[]>(inputs.length ? "operators/" + item.identifier : null, {
    values: inputs,
  })
  const folder = item.category.join("/")
  const record = repo + "/blob/main/library/" + folder + "/" + item.identifier + ".json"
  const source = entry?.references.find(reference => reference.field === "definition")
  const links = useEntryLinks(entry, catalog)
  const definition = links.text("definition", entry?.definition ?? item.definition ?? "")

  return (
    <article ref={measure} className="library detail">
      <Crumbs category={folder} />
      <div className="title-row row spread wrap">
        <div className="row wrap entry-heading">
          <h1>
            <EntryName item={item} />
          </h1>
          {entry?.ontology_source && (
            <Link href={"/library/sources/" + entry.ontology_source.prefix} translate="no">
              {entry.ontology} <Icon name="right" />
            </Link>
          )}
        </div>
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
      {source && item.definition ? (
        <QuotedDefinition text={definition}>
          <External href={source.url}>{source.name}</External>
        </QuotedDefinition>
      ) : (
        <p className="definition">{definition}</p>
      )}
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
      {entry && <EntryDetails entry={entry} record={record} catalog={catalog} links={links} />}
    </article>
  )
}
