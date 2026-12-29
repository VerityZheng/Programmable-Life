import { useEffect, useRef, useState } from "react"
import { type Page, type Summary, useRequest } from "../client"
import { colorAt, colors } from "../visualization/colors"
import { Icon } from "./Icon"

type Props = {
  title: "Search Library" | "Select" | "Add to Build"
  selected: Summary[]
  maxSelection?: number
  onApply: (items: Summary[]) => void
  onClose: () => void
}

const limit = 24

function pageLabel(page: Page | undefined, offset: number) {
  if (!page) return "Searching…"
  const count = page.items.length
  if (!count) return "No matches"
  if (!offset && !page.more) return count + (count === 1 ? " result" : " results")
  return `${offset + 1}–${offset + count}${page.more ? " +" : ""}`
}

export function ComponentSearch({ title, selected, maxSelection, onApply, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState("")
  const [offset, setOffset] = useState(0)
  const [chosen, setChosen] = useState(selected)
  const multiple = title === "Select"
  const maximum = Math.min(maxSelection ?? colors.length, colors.length)
  const params = new URLSearchParams({
    query,
    offset: String(offset),
    limit: String(limit),
    runnable: String(title !== "Search Library"),
  })
  const { data, error } = useRequest<Page>("library?" + params, undefined, query ? 150 : 0)

  useEffect(() => {
    const current = dialog.current!
    current.showModal()
    current.querySelector("input")?.focus()
    return () => current.close()
  }, [])

  function pick(entry: Summary) {
    if (!multiple) {
      onApply([entry])
      return
    }
    const rest = chosen.filter(item => item.identifier !== entry.identifier)
    if (rest.length !== chosen.length) setChosen(rest)
    else if (chosen.length < maximum) setChosen([...chosen, entry])
  }

  return (
    <dialog
      ref={dialog}
      className="catalog"
      aria-labelledby="catalog-title"
      onCancel={onClose}
      onClick={event => {
        if (event.target === dialog.current) onClose()
      }}
    >
      <div className="catalog-body">
        <header className="row spread">
          <h2 id="catalog-title">{title}</h2>
          <button aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <label className="search-field">
          <Icon name="search" />
          <input
            type="search"
            value={query}
            maxLength={120}
            placeholder="Search by name or alias"
            aria-label="Search by name or alias"
            onKeyDown={event => {
              if (
                event.key === "Enter" &&
                !event.nativeEvent.isComposing &&
                data?.items.length === 1
              )
                pick(data.items[0]!)
            }}
            onChange={event => {
              setQuery(event.target.value)
              setOffset(0)
            }}
          />
        </label>
        <div className="row spread caption">
          <span role="status">{error ?? pageLabel(data, offset)}</span>
          <span>Name · A–Z</span>
        </div>
        <div className="matches">
          {data?.items.map(entry => {
            const index = chosen.findIndex(item => item.identifier === entry.identifier)
            return (
              <button
                key={entry.identifier}
                aria-pressed={index >= 0}
                disabled={multiple && index < 0 && chosen.length >= maximum}
                style={{ color: index >= 0 ? colorAt(index) : undefined }}
                onClick={() => pick(entry)}
              >
                <span>
                  {entry.display_name}
                  <small>{entry.name}</small>
                </span>
                {index < 0 && <Icon name={multiple ? "add" : "right"} />}
                {index >= 0 && (multiple ? index + 1 : <Icon name="check" />)}
              </button>
            )
          })}
        </div>
        {(offset > 0 || data?.more) && (
          <div className="row spread">
            <button disabled={offset === 0} onClick={() => setOffset(offset - limit)}>
              Previous
            </button>
            <button disabled={!data?.more} onClick={() => setOffset(offset + limit)}>
              Next
            </button>
          </div>
        )}
        {multiple && (
          <footer>
            <div className="row wrap chips">
              {chosen.map((entry, i) => (
                <button
                  key={entry.identifier}
                  style={{ color: colorAt(i) }}
                  aria-label={`Remove ${entry.display_name}`}
                  onClick={() => pick(entry)}
                >
                  {i + 1} · {entry.display_name} <Icon name="close" />
                </button>
              ))}
            </div>
            <div className="row spread">
              <button disabled={!chosen.length} onClick={() => setChosen([])}>
                Clear selection
              </button>
              <button className="primary" onClick={() => onApply(chosen)}>
                Apply · {chosen.length}/{maximum}
              </button>
            </div>
          </footer>
        )}
      </div>
    </dialog>
  )
}
