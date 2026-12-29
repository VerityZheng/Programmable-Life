import { useEffect, useState } from "react"

export type Summary = {
  identifier: string
  name: string
  display_name: string
  formula: string | null
  breakpoints: number[]
}
type PassCost = {
  comparisons: string
  multiply_accumulates: string
  read_bytes: string
  write_bytes: string
  logical_traffic_bytes: string
}
type ResourceCost = {
  scope: string
  symbols: Record<string, string>
  forward: PassCost
  backward: (PassCost & { rule: string }) | null
  time_complexity: string
  auxiliary_space_complexity: string
}
type EntryReference = {
  field: "definition" | "backward"
  name: string
  url: string
}
type Mention = { start: number; end: number; target: string }
export type Entry = Summary & {
  links: {
    mentions: Record<string, Mention[]>
    referenced_by: string[]
    ambiguous_terms: Record<string, string[]>
  }
  resource_cost: ResourceCost | null
  max_values: number
  category: string[]
  definition: string
  properties: string[]
  input: string | null
  output: string | null
  parameters: string[]
  hyperparameters: string[]
  ontology: string | null
  ontology_source: { prefix: string; source: string; name: string } | null
  references: EntryReference[]
  visualization: "function_curve" | null
  runnable: boolean
}
export type Page = { items: Summary[]; more: boolean }
export type Node = { identifier: string; operator: string; input: string }
export type Graph = { name: string; nodes: Node[] }
type Comparison = { name: string; graph: string; outputs: string[] }
export type Plans = {
  limits: { max_nodes: number; max_values: number }
  composition: Record<string, Graph>
  comparison: Record<string, Comparison>
  evaluation: Record<string, Comparison & { metric: string; tolerance: number }>
}
export type Run = {
  traces: Record<string, number[]>
  evaluation?: { metric: string; value: number; tolerance: number; passed: boolean }
}

type ResponseState<T> = { key: string; data?: T; error?: string }

export function useRequest<T>(path: string | null, body?: unknown, delay = 0): ResponseState<T> {
  const payload = JSON.stringify(body)
  const key = path + "|" + (payload ?? "")
  const [state, update] = useState<ResponseState<T>>({ key: "" })

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/" + path, {
          method: payload ? "POST" : "GET",
          headers: payload ? { "Content-Type": "application/json" } : {},
          body: payload,
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(String(response.status))
        const data: T = await response.json()
        if (!controller.signal.aborted) update({ key, data })
      } catch {
        if (!controller.signal.aborted) {
          update({ key, error: "Unable to load this result. Check the local service." })
        }
      }
    }, delay)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [path, payload, key, delay])

  return state.key === key ? state : { key }
}
