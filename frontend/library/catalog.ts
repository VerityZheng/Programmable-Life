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

type Ontology = Listing & {
  prefix: string
  source: string
  files: Record<string, string>
}

type Standard = Listing & {
  identifier: string
  designation: string
  publishers: Record<string, string>
}

export type Source = Ontology | Standard
export type Item = EntryCard | Source
type Citation = { source: string; locator: string; name: string; url: string }
type Category = {
  definition: string
  reference: Citation
  ontology: string
  ontology_kind: "class" | "subset"
  ontology_url: string
}
export type Catalog = {
  folders: string[]
  categories: Record<string, Category>
  cost_citations: Record<string, Citation[]>
  items: Item[]
}
export const repo = "https://github.com/VerityZheng/Programmable-Life"
export const isSource = (item: Item): item is Source => !("display_name" in item)
export const isStandard = (item: Item): item is Standard => "designation" in item
export const sourceId = (item: Source) => (isStandard(item) ? item.identifier : item.prefix)
export const shortName = (item: Item) =>
  isStandard(item)
    ? item.designation
    : isSource(item)
      ? item.prefix.toUpperCase()
      : item.display_name
const slug = (name: string) => name.replaceAll("_", "-")
export const categoryUrl = (path: string) => (path ? "/library/browse/" + slug(path) : "/library")
export const heading = (folder: string) =>
  folder
    .split("/")
    .at(-1)!
    .split("_")
    .map((word, i) =>
      i > 0 && word === "and" ? word : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ")

export function linkFor(item: Item) {
  if (isStandard(item)) return "/library/standards/" + slug(item.identifier)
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
      if (!isSource(item))
        fields.push(item.identifier, ...item.aliases, item.ontology ?? "", item.formula ?? "")
      const targets = fields.map(normalize)
      return words.length > 0 && words.every(word => targets.some(value => value.includes(word)))
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
}
