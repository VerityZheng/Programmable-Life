import { Fragment, useMemo, type ReactNode } from "react"
import type { Entry } from "../client"
import { Icon } from "../components/Icon"
import { isSource, linkFor, type Catalog, type EntryCard } from "./catalog"
import { Link } from "./navigation"

export function useEntryLinks(entry: Entry | undefined, catalog: Catalog) {
  const targets = useMemo(() => {
    const cards = new Map<string, EntryCard>()
    for (const item of catalog.items) {
      if (!isSource(item)) cards.set(item.identifier, item)
    }
    return cards
  }, [catalog])

  function text(field: string, value: string) {
    const mentions = entry?.links.mentions[field]
    if (!mentions?.length) return value

    // The index uses Unicode code points, not JavaScript string offsets.
    const characters = Array.from(value)
    const parts: ReactNode[] = []
    let cursor = 0
    for (const { start, end, target } of mentions) {
      const card = targets.get(target)
      if (!card) continue
      parts.push(characters.slice(cursor, start).join(""))
      parts.push(
        <Link key={start} className="term-link" href={linkFor(card)}>
          {characters.slice(start, end).join("")}
        </Link>,
      )
      cursor = end
    }
    parts.push(characters.slice(cursor).join(""))
    return parts
  }

  function list(field: string, values: string[]) {
    if (!values.length) return "None"
    return values.map((value, i) => (
      <Fragment key={i}>
        {i > 0 && ", "}
        {text(field + "." + i, value)}
      </Fragment>
    ))
  }

  const referencedBy = entry?.links.referenced_by.flatMap(id => targets.get(id) ?? []) ?? []
  return { text, list, referencedBy }
}

export type EntryLinks = ReturnType<typeof useEntryLinks>

export function Backlinks({ entries }: { entries: EntryCard[] }) {
  if (!entries.length) return null
  return (
    <details className="backlinks">
      <summary>
        <span>
          Referenced by <span className="number">{entries.length}</span>
        </span>
        <Icon name="down" />
      </summary>
      <ul>
        {entries.map(item => (
          <li key={item.identifier}>
            <Link href={linkFor(item)}>
              {item.name}
              {item.display_name !== item.name && " (" + item.display_name + ")"}{" "}
              <Icon name="right" />
            </Link>
          </li>
        ))}
      </ul>
    </details>
  )
}
