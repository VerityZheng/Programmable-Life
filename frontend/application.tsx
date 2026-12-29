import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { type Summary, useRequest } from "./client"
import { Icon } from "./components/Icon"
import { LaboratoryHome, labSections, Reserved, silicon, Workspaces } from "./components/Sections"
import { Laboratory, modes } from "./laboratory/Laboratory"
import { Browse } from "./library/Browse"
import { Library, Ontology } from "./library/Library"
import { heading, isSource, linkFor, matchesPath, repo, type Catalog } from "./library/catalog"
import { go, Link, useLocation } from "./library/navigation"
import "./styles.css"
import "./library/library.css"
import "./components/sections.css"

const labPath = (mode: (typeof modes)[number]) => silicon + "/" + mode.toLowerCase()

function Application() {
  const url = useLocation()
  const path = url.pathname.replace(/\/+$/, "") || "/library"
  const [selection, select] = useState<Summary[]>()
  const labHome = path === "/laboratory"
  const lab = labHome || path.startsWith("/laboratory/")
  const reserved = labSections.find(section => section.href === path && path !== silicon)
  const { data, error } = useRequest<Catalog>(lab ? null : "browse")
  const item = data?.items.find(candidate => matchesPath(candidate, path))
  const category = path.match(/^\/library\/browse\/(.+)$/)?.[1]?.replaceAll("-", "_") ?? ""
  const browsing = path === "/library" || (!!category && data?.folders.includes(category))
  const [lastTool, rememberTool] = useState<(typeof modes)[number]>("Compare")
  const mode =
    path === silicon
      ? lastTool
      : modes.find(name => labPath(name) === path || "/laboratory/" + name.toLowerCase() === path)
  const [searchRequested, requestSearch] = useState(false)
  const notFound = lab ? !labHome && !mode && !reserved : !!data && !browsing && !item
  let pageName = lab ? "Laboratory" : "Library"
  if (notFound) pageName = "Page not found"
  else if (mode) pageName = mode + " · Silicon Laboratory"
  else if (reserved) pageName = reserved.name
  else if (item) pageName = item.name
  else if (category) pageName = heading(category)

  useEffect(() => {
    if (!mode) return
    rememberTool(mode)
    if (path !== labPath(mode)) go(labPath(mode), true)
  }, [path, mode])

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
    go(labPath("Compare"))
  }
  return (
    <>
      <header className="mast">
        <div className="container row">
          <Link className="brand" href="/library" aria-label="Programmable-Life home">
            <img alt="" src="/mark.svg" />
            Programmable-Life
          </Link>
          <Workspaces lab={lab} />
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
      <main className={"container" + (browsing || labHome ? " browsing" : "")}>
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
        {labHome && <LaboratoryHome />}
        {reserved && <Reserved section={reserved} />}
        {notFound && (
          <section className="nothing">
            <h1>Page not found</h1>
            {lab ? (
              <Link href="/laboratory">Laboratory overview</Link>
            ) : (
              <Link href="/library">Library overview</Link>
            )}
          </section>
        )}
        <Laboratory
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
