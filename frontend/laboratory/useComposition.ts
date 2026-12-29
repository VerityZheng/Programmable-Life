import { useRef, useState, type DragEvent } from "react"
import { type Node, type Page, type Plans, type Summary, useRequest } from "../client"

export type Draft = { nodes: Node[]; extras: Summary[] }

export type BuildProps = {
  plans: Plans
  draft?: Draft
  onChange: (draft?: Draft) => void
}

export function useComposition({ plans, draft, onChange }: BuildProps) {
  const { data, error } = useRequest<Page>("library?runnable=true&limit=6")
  const [target, setTarget] = useState<number>()
  const dragging = useRef<Summary | Node | null>(null)
  const example = Object.values(plans.composition)[0]
  const nodes = draft?.nodes ?? []
  const extras = draft?.extras ?? []
  const components = [
    ...new Map([...(data?.items ?? []), ...extras].map(item => [item.identifier, item])).values(),
  ]
  const capacity = plans.limits.max_nodes
  const full = nodes.length >= capacity

  function update(order: Node[], additions = extras) {
    const chain = order.map((node, i) => ({
      ...node,
      input: order[i - 1]?.identifier ?? "input",
    }))
    onChange({ nodes: chain, extras: additions })
  }

  function add(item: Summary, position = nodes.length) {
    if (full) return
    let number = nodes.length + 1
    while (nodes.some(node => node.identifier === "layer_" + number)) number++
    const next = [...nodes]
    next.splice(position, 0, {
      identifier: "layer_" + number,
      operator: item.identifier,
      input: "input",
    })
    const known = components.some(component => component.identifier === item.identifier)
    update(next, known ? extras : [...extras, item])
  }

  function move(from: number, to: number) {
    if (from < 0 || from === to) return
    const next = [...nodes]
    const [node] = next.splice(from, 1)
    next.splice(to, 0, node!)
    update(next)
  }

  function start(event: DragEvent, item: Summary | Node) {
    dragging.current = item
    event.dataTransfer.effectAllowed = "operator" in item ? "move" : "copy"
    event.dataTransfer.setData("text/plain", item.identifier)
  }

  function finish() {
    dragging.current = null
    setTarget(undefined)
  }

  function dropZone(position: number) {
    return {
      onDragOver(event: DragEvent) {
        if (!dragging.current) return
        event.preventDefault()
        event.stopPropagation()
        setTarget(position)
      },
      onDrop(event: DragEvent) {
        const item = dragging.current
        if (!item) return
        event.preventDefault()
        event.stopPropagation()
        if ("operator" in item) {
          const from = nodes.indexOf(item)
          move(from, from < position ? position - 1 : position)
        } else {
          add(item, position)
        }
        finish()
      },
    }
  }

  return {
    nodes,
    components,
    capacity,
    full,
    loading: !data && !error,
    error,
    target,
    start,
    finish,
    dropZone,
    add,
    move,
    remove: (index: number) => update(nodes.filter((_, i) => i !== index)),
    clear: () => update([]),
    loadExample: example ? () => onChange({ nodes: example.nodes, extras }) : undefined,
  }
}
