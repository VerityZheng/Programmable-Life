import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { type Page, type Summary, useRequest } from "./client"
import { ComponentSearch } from "./components/ComponentSearch"
import { Icon } from "./components/Icon"
import { Laboratory } from "./laboratory/Laboratory"
import { Library } from "./library/Library"
import "./styles.css"

function Application() {
  const [workspace, open] = useState<"Library" | "Laboratory">("Library")
  const [search, showSearch] = useState(false)
  const [entry, choose] = useState<Summary>()
  const [selection, select] = useState<Summary[]>()
  const [mode, setMode] = useState<"Compare" | "Build" | "Evaluate">("Compare")
  const { data, error } = useRequest<Page>("library?limit=1")
  const active = entry ?? data?.items[0]

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        if (!document.querySelector("dialog[open]")) showSearch(true)
      }
    }
    window.addEventListener("keydown", shortcut)
    return () => window.removeEventListener("keydown", shortcut)
  }, [])

  function compare(item: Summary) {
    select([item])
    setMode("Compare")
    open("Laboratory")
  }

  return (
    <>
      <header className="mast">
        <div className="container row">
          <div className="brand">
            <img alt="" src="/mark.svg" />
            Programmable-Life
          </div>
          <nav className="row" aria-label="Workspace">
            {(["Library", "Laboratory"] as const).map(name => (
              <button key={name} aria-pressed={workspace === name} onClick={() => open(name)}>
                {name}
              </button>
            ))}
          </nav>
          <button
            className="search-button"
            onClick={() => showSearch(true)}
            aria-label="Search Library"
          >
            <Icon name="search" />
            <span>Search Library</span>
            <kbd>Ctrl K</kbd>
          </button>
        </div>
      </header>
      <main className="container">
        {error && <p role="alert">{error}</p>}
        {data && !active && <p role="status">No entries in the Library.</p>}
        {active && workspace === "Library" && (
          <Library key={active.identifier} item={active} onCompare={compare} />
        )}
        <Laboratory
          active={workspace === "Laboratory"}
          selected={selection}
          onSelect={select}
          mode={mode}
          onMode={setMode}
        />
      </main>
      {search && (
        <ComponentSearch
          title="Search Library"
          selected={active ? [active] : []}
          onClose={() => showSearch(false)}
          onApply={items => {
            choose(items[0])
            open("Library")
            showSearch(false)
          }}
        />
      )}
    </>
  )
}

createRoot(document.getElementById("root")!).render(<Application />)
