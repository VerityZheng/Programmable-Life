import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { type Summary, useRequest } from "./client"
import { Icon } from "./components/Icon"
import { Laboratory, modes } from "./laboratory/Laboratory"
import { Browse } from "./library/Browse"
import { Library, Ontology } from "./library/Library"
import { isSource, linkFor, matchesPath, repo, type Catalog } from "./library/catalog"
import { go, Link, useLocation } from "./library/navigation"
import "./styles.css"
import "./library/library.css"

const labPath = (mode: (typeof modes)[number]) => "/laboratory/" + mode.toLowerCase()

function Application() {
  const url = useLocation()
  const path = url.pathname.replace(/\/+$/, "") || "/library"
  const [selection, select] = useState<Summary[]>()
  const lab = path === "/laboratory" || modes.some(name => labPath(name) === path)
  const { data, error } = useRequest<Catalog>(lab ? null : "browse")
  const item = data?.items.find(candidate => matchesPath(candidate, path))
  const category = path.match(/^\/library\/browse\/(.+)$/)?.[1]?.replaceAll("-", "_") ?? ""
  const browsing = path === "/library" || (!!category && data?.folders.includes(category))
  const mode = modes.find(name => labPath(name) === path) ?? "Compare"
  const [lastTool, rememberTool] = useState(labPath(mode))
  const [searchRequested, requestSearch] = useState(false)
  const pageName = item?.name ?? (lab ? mode : "Library")

  useEffect(() => {
    if (lab) rememberTool(labPath(mode))
  }, [lab, mode])

  useEffect(() => {
    if (!searchRequested) return
    if (!browsing) return go("/library")
    if (!data) return
    const field = document.querySelector<HTMLInputElement>("#library-search")
    field?.focus()
    field?.select()
    requestSearch(false)
  }, [searchRequested, browsing, data])
  useEffect(() => {
    if (item && path !== linkFor(item)) go(linkFor(item), true)
  }, [item, path])
  useEffect(() => {
    document.title = pageName + " · Programmable-Life"
    window.scrollTo(0, 0)
  }, [pageName, path])

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        requestSearch(true)
      }
    }
    window.addEventListener("keydown", shortcut)
    return () => window.removeEventListener("keydown", shortcut)
  }, [])

  function compare(item: Summary) {
    select([item])
    go("/laboratory/compare")
  }
  return (
    <>
      <header className="mast">
        <div className="container row">
          <Link className="brand" href="/library">
            <img alt="" src="/mark.svg" />
            Programmable-Life
          </Link>
          <nav className="row" aria-label="Workspace">
            <Link href="/library" aria-current={!lab ? "page" : undefined}>
              Library
            </Link>
            <Link href={lastTool} aria-current={lab ? "page" : undefined}>
              Laboratory
            </Link>
          </nav>
          <div className="mast-actions">
            {!browsing && (
              <button
                className="search-button"
                onClick={() => requestSearch(true)}
                aria-label="Search Library"
              >
                <Icon name="search" />
                <span>Search</span>
                <kbd>Ctrl K</kbd>
              </button>
            )}
            <a
              className="project-link"
              href={repo}
              aria-label="GitHub repository"
              target="_blank"
              rel="noreferrer"
            >
              GitHub <Icon name="arrow" />
            </a>
          </div>
        </div>
      </header>
      <main className={"container" + (browsing ? " browsing" : "")}>
        {error && <p role="alert">{error}</p>}
        {!lab && !data && !error && <p role="status">Loading Library…</p>}
        {data && browsing && (
          <Browse catalog={data} category={category} query={url.searchParams.get("q") ?? ""} />
        )}
        {data &&
          item &&
          (isSource(item) ? (
            <Ontology item={item} items={data.items} />
          ) : (
            <Library key={item.identifier} item={item} onCompare={compare} />
          ))}
        {data && !lab && !browsing && !item && (
          <section className="nothing">
            <h1>Page not found</h1>
            <Link href="/library">Browse the Library</Link>
          </section>
        )}
        <Laboratory
          active={lab}
          selected={selection}
          onSelect={select}
          mode={mode}
          onMode={name => go(labPath(name))}
        />
      </main>
    </>
  )
}

createRoot(document.getElementById("root")!).render(<Application />)
