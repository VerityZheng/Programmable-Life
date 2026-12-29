import { useEffect, useState, type ComponentProps } from "react"
import { Icon } from "../components/Icon"
import { categoryUrl, heading, pathFor } from "./catalog"

const locationKey = () => location.pathname + location.search

export function useLocation() {
  const [key, set] = useState(locationKey)
  useEffect(() => {
    const sync = () => set(locationKey())
    window.addEventListener("popstate", sync)
    return () => window.removeEventListener("popstate", sync)
  }, [])
  return new URL(key, location.origin)
}

export function go(href: string, replace = false) {
  if (locationKey() === href) return
  if (replace) history.replaceState(null, "", href)
  else history.pushState(null, "", href)
  window.dispatchEvent(new PopStateEvent("popstate"))
}

export function Link({ href, children, ...attrs }: ComponentProps<"a"> & { href: string }) {
  return (
    <a
      {...attrs}
      href={href}
      onClick={e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        e.preventDefault()
        go(href)
        window.scrollTo({ top: 0, behavior: "instant" })
      }}
    >
      {children}
    </a>
  )
}

export function Crumbs({ category, current = false }: { category: string; current?: boolean }) {
  return (
    <nav className="trail" aria-label="Category path">
      <Link href="/library">Library</Link>
      {pathFor(category).map(path => (
        <span key={path}>
          <Icon name="chevron" />
          {current && path === category ? (
            <span aria-current="page">{heading(path)}</span>
          ) : (
            <Link href={categoryUrl(path)}>{heading(path)}</Link>
          )}
        </span>
      ))}
    </nav>
  )
}

export function CopyAddress() {
  const [state, update] = useState<"copy" | "done" | "manual">("copy")
  useEffect(() => {
    if (state !== "done") return
    const timer = window.setTimeout(() => update("copy"), 1800)
    return () => clearTimeout(timer)
  }, [state])
  if (state === "manual")
    return (
      <input
        autoFocus
        aria-label="Page address"
        readOnly
        value={location.href}
        onFocus={e => e.target.select()}
      />
    )
  return (
    <button
      className="copy-btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href)
          update("done")
        } catch {
          update("manual")
        }
      }}
    >
      {state === "done" ? <Icon name="check" /> : <Icon name="link" />}
      <span aria-live="polite">{state === "done" ? "Copied" : "Copy link"}</span>
    </button>
  )
}
