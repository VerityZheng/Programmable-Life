import { useEffect, useRef, useState } from "react"
import { Icon, type IconName } from "../components/Icon"
import { LibrarySections, libraryGroups } from "../components/Sections"
import { Helix, MiniCurve } from "./Artwork"
import {
  categoryUrl,
  filterItems,
  heading,
  isSource,
  isStandard,
  linkFor,
  pathFor,
  shortName,
  sourceId,
  type Catalog,
  type Item,
} from "./catalog"
import { EntryName, External } from "./Library"
import { Crumbs, go, Link } from "./navigation"

type BrowserProps = { catalog: Catalog; category: string; query: string }

function BrowseTree({ folders, current }: { folders: string[]; current: string }) {
  const [expanded, open] = useState(new Set(current ? pathFor(current) : []))
  useEffect(() => {
    if (current) open(before => new Set([...before, ...pathFor(current)]))
  }, [current])
  function toggle(path: string) {
    const next = new Set(expanded)
    if (next.has(path)) next.delete(path)
    else next.add(path)
    open(next)
  }
  function children(parent: string): string[] {
    return folders.filter(path => path.split("/").slice(0, -1).join("/") === parent)
  }
  function branch(path: string, icon?: IconName) {
    const nested = children(path)
    const isOpen = expanded.has(path)
    const name = heading(path)
    return (
      <li key={path}>
        <div className={current === path ? "folder-row active" : "folder-row"}>
          <Link href={categoryUrl(path)} aria-current={current === path ? "page" : undefined}>
            {icon && <Icon name={icon} />}
            <span>{name}</span>
          </Link>
          {!!nested.length && (
            <button
              aria-expanded={isOpen}
              aria-label={(isOpen ? "Collapse " : "Expand ") + name}
              onClick={() => toggle(path)}
            >
              <Icon name="chevron" />
            </button>
          )}
        </div>
        {isOpen && nested.length > 0 && <ul>{nested.map(child => branch(child))}</ul>}
      </li>
    )
  }
  return (
    <nav className="tree-nav" aria-label="Browse categories">
      <h2>Browse</h2>
      <ul>
        <li>
          <div className={!current ? "folder-row active" : "folder-row"}>
            <Link href="/library" aria-current={!current ? "page" : undefined}>
              <Icon name="home" />
              Overview
            </Link>
          </div>
        </li>
      </ul>
      {libraryGroups.map(group => {
        const available = group.sections.filter(section => folders.includes(section.path))
        if (!available.length) return null
        return (
          <section key={group.name}>
            <h3 className="group-label">{group.name}</h3>
            <ul>{available.map(section => branch(section.path, section.icon))}</ul>
          </section>
        )
      })}
    </nav>
  )
}

function Card({ item }: { item: Item }) {
  const source = isSource(item)
  return (
    <Link
      className={"entry-card " + (source ? "source-card" : "concept-card")}
      href={linkFor(item)}
    >
      <div className="entry-copy">
        <div className="type-line">
          <Icon name={isStandard(item) ? "standards" : source ? "ontology" : "function"} />
          {heading(item.category.join("/"))}
        </div>
        <h3>
          <EntryName item={item} />
        </h3>
        {item.definition && <p>{item.definition}</p>}
      </div>
      {!source && item.identifier === "rectified_linear_unit" && (
        <div className="mini-plot">
          <MiniCurve />
          <span>{item.formula}</span>
        </div>
      )}
      <Icon name="arrow" />
    </Link>
  )
}

const pageSize = 24

function Section({ name, items }: { name: string; items: Item[] }) {
  const [visible, show] = useState(pageSize)
  if (!items.length) return null
  return (
    <section className="result-group">
      <h2>
        {name} <span className="number">{items.length}</span>
      </h2>
      {items.slice(0, visible).map(item => (
        <Card key={linkFor(item)} item={item} />
      ))}
      {visible < items.length && (
        <button onClick={() => show(visible + pageSize)}>
          Show more <Icon name="down" />
        </button>
      )}
    </section>
  )
}

export function Browse({ catalog, category, query }: BrowserProps) {
  const input = useRef<HTMLInputElement>(null)
  const base = categoryUrl(category)
  const searching = !!query.trim()
  const home = !category && !searching
  const description = catalog.categories[category]
  const citation =
    description &&
    catalog.items.find(item => isSource(item) && sourceId(item) === description.reference.source)
  const found = filterItems(catalog.items, category, query)
  const entries = found.filter(item => !isSource(item))
  const sources = found.filter(isSource)
  const childFolders = catalog.folders.filter(
    path => path.slice(0, path.lastIndexOf("/")) === category && path.includes("/"),
  )
  function edit(value: string) {
    const url = value ? base + "?q=" + encodeURIComponent(value) : base
    go(url, !!query)
  }
  function clear() {
    edit("")
    input.current?.focus()
  }
  return (
    <div className="overview">
      <section className="library-hero">
        <Helix />
        <div className="hero-type">
          <h1>{!category || searching ? "Library" : heading(category.split("/")[0]!)}</h1>
          <form
            role="search"
            className="finder"
            onSubmit={event => {
              event.preventDefault()
              if (searching && found[0]) go(linkFor(found[0]))
            }}
          >
            <Icon name="search" />
            <input
              ref={input}
              id="library-search"
              aria-label="Search Library"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={query}
              maxLength={120}
              placeholder={
                category ? "Search across the Library" : "Search by name or abbreviation"
              }
              onChange={e => edit(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Escape") {
                  if (query) clear()
                  else input.current?.blur()
                }
              }}
            />
            {query ? (
              <button type="button" aria-label="Clear search" onClick={clear}>
                <Icon name="close" />
              </button>
            ) : (
              <kbd>Ctrl K</kbd>
            )}
          </form>
        </div>
      </section>
      {home ? (
        <LibrarySections />
      ) : (
        <div className="columns">
          <BrowseTree folders={catalog.folders} current={category} />
          <div className="results">
            {searching ? (
              <div className="search-context" role="status">
                {found.length} {found.length === 1 ? "result" : "results"} in the Library
              </div>
            ) : (
              category && (
                <div className="folder-contents">
                  <Crumbs category={category} current />
                  {description && (
                    <section className="category-intro">
                      <h2>{heading(category)}</h2>
                      <p>
                        “{description.definition}”{" "}
                        <small>
                          Quoted from{" "}
                          <span translate="no">
                            {citation && isStandard(citation) ? (
                              <Link
                                href={
                                  linkFor(citation) +
                                  "?clause=" +
                                  encodeURIComponent(description.reference.locator)
                                }
                              >
                                {citation.designation}, {description.reference.locator}
                              </Link>
                            ) : (
                              <External href={description.reference.url}>
                                {citation ? shortName(citation) : description.reference.name}
                              </External>
                            )}
                          </span>
                          .
                        </small>
                      </p>
                      <span translate="no">
                        <External href={description.ontology_url}>{description.ontology}</External>
                      </span>
                    </section>
                  )}
                  {childFolders.length > 0 && (
                    <div className="subfolders">
                      {childFolders.map(path => (
                        <Link key={path} href={categoryUrl(path)}>
                          <Icon name="folder" />
                          {heading(path)}
                          <Icon name="chevron" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
            <Section
              key={"entries:" + category + "?" + query}
              name="Knowledge entries"
              items={entries}
            />
            <Section
              key={"sources:" + category + "?" + query}
              name="Ontology sources"
              items={sources.filter(item => !isStandard(item))}
            />
            <Section
              key={"standards:" + category + "?" + query}
              name="Standards"
              items={sources.filter(isStandard)}
            />
            {!found.length && (!childFolders.length || searching) && (
              <div className="nothing">
                {searching ? (
                  <>
                    <h2>No matches</h2>
                    <p>Try a full name, an abbreviation, or a different keyword.</p>
                    <button onClick={clear}>Clear search</button>
                  </>
                ) : (
                  <>
                    <h2>Stay tuned.</h2>
                    <Link href="/library">
                      <Icon name="left" />
                      Library overview
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
