import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { useRequest } from "./client"
import { Icon } from "./components/Icon"
import {
  hardware,
  LaboratoryHome,
  labSections,
  Reserved,
  silicon,
  siliconTools,
  Workspaces,
} from "./components/Sections"
import { Laboratory } from "./laboratory/Laboratory"
import { Browse } from "./library/Browse"
import { Library, SourcePage } from "./library/Library"
import { heading, isSource, linkFor, matchesPath, repo, type Catalog } from "./library/catalog"
import { go, Link, useLocation } from "./library/navigation"
import "./styles.css"
import "./library/library.css"
import "./components/sections.css"

function Application() {
  const url = useLocation()
  const path = url.pathname.replace(/\/+$/, "") || "/library"
  const labHome = path === "/laboratory"
  const siliconHome = path === silicon
  const lab = labHome || path.startsWith("/laboratory/")
  const reserved =
    path === hardware.href
      ? hardware
      : labSections.find(section => section.href === path && path !== silicon)
  const { data, error } = useRequest<Catalog>(lab || reserved ? null : "browse")
  const item = data?.items.find(candidate => matchesPath(candidate, path))
  const category = path.match(/^\/library\/browse\/(.+)$/)?.[1]?.replaceAll("-", "_") ?? ""
  const browsing = path === "/library" || (!!category && data?.folders.includes(category))
  const tool = siliconTools.find(
    item => item.href === path || item.href.replace(silicon, "/laboratory") === path,
  )
  const [searchRequested, requestSearch] = useState(false)
  const notFound = lab
    ? !labHome && !siliconHome && !tool && !reserved
    : !!data && !browsing && !item
  let pageName = lab ? "Laboratory" : "Library"
  if (notFound) pageName = "Page not found"
  else if (siliconHome) pageName = "Silicon Laboratory"
  else if (tool) pageName = tool.name + " · Silicon Laboratory"
  else if (reserved) pageName = reserved.name
  else if (item) pageName = item.name
  else if (category) pageName = heading(category)

  useEffect(() => {
    const canonical =
      tool?.href ??
      path.replace(/^\/library\/browse\/ontology(?=\/|$)/, "/library/browse/ontologies")
    if (canonical !== path) go(canonical + url.search, true)
  }, [path, tool, url.search])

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
        {!lab && !reserved && !data && !error && <p role="status">Loading Library…</p>}
        {data && browsing && (
          <Browse catalog={data} category={category} query={url.searchParams.get("q") ?? ""} />
        )}
        {data &&
          item &&
          (isSource(item) ? (
            <SourcePage item={item} catalog={data} clause={url.searchParams.get("clause")} />
          ) : (
            <Library key={item.identifier} item={item} catalog={data} />
          ))}
        {labHome && <LaboratoryHome />}
        {reserved && <Reserved section={reserved} parent={lab ? "/laboratory" : "/library"} />}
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
          home={siliconHome}
          tool={tool}
          componentId={siliconHome || tool ? url.searchParams.get("component") : null}
        />
      </main>
    </>
  )
}

createRoot(document.getElementById("root")!).render(<Application />)
