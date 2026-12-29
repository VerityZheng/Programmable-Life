import type { Summary } from "../client"

type Listing = {
  category: string[]
  keywords: string[]
  name: string
  definition: string | null
}

export type EntryCard = Listing &
  Summary & {
    slug: string | null
    aliases: string[]
    ontology: string | null
  }

export type Source = Listing & {
  prefix: string
  source: string
  files: Record<string, string>
}

export type Item = EntryCard | Source
export type Catalog = { folders: string[]; items: Item[] }
export const repo = "https://github.com/VerityZheng/Programmable-Life"
export const isSource = (item: Item): item is Source => "prefix" in item
export const shortName = (item: Item) =>
  isSource(item) ? item.prefix.toUpperCase() : item.display_name
const slug = (name: string) => name.replaceAll("_", "-")
export const categoryUrl = (path: string) => (path ? "/library/browse/" + slug(path) : "/library")
export const heading = (folder: string) =>
  folder
    .split("/")
    .at(-1)!
    .split("_")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")

export function linkFor(item: Item) {
  if (isSource(item)) return "/library/sources/" + item.prefix
  return "/library/" + slug(item.slug || item.identifier)
}

export function matchesPath(item: Item, path: string) {
  return linkFor(item) === path || (!isSource(item) && path === "/library/" + slug(item.identifier))
}

export const pathFor = (category: string) =>
  category.split("/").map((_, i, parts) => parts.slice(0, i + 1).join("/"))

const normalize = (v: string) =>
  v
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "")

export function filterItems(items: Item[], category: string, query: string) {
  const term = query.trim()
  const words = term.split(/\s+/).map(normalize).filter(Boolean)
  return items
    .filter(item => {
      const path = item.category.join("/")
      if (!term) return !category || path === category || path.startsWith(category + "/")
      const fields = [item.name, shortName(item), path, item.definition ?? "", ...item.keywords]
      if (!isSource(item)) fields.push(item.identifier, ...item.aliases, item.formula ?? "")
      const targets = fields.map(normalize)
      return words.length > 0 && words.every(word => targets.some(value => value.includes(word)))
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
}
