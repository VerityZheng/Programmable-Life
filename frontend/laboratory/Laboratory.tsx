import { useEffect, useState } from "react"
import { type Entry, type Plans, type Summary, useRequest } from "../client"
import { BackLink, Reserved, silicon, SiliconHome, siliconTools } from "../components/Sections"
import { go } from "../library/navigation"
import { usePlotWidth } from "../visualization/FunctionCurve"
import { Build } from "./Build"
import { Compare } from "./Compare"
import type { Draft } from "./useComposition"

type Props = {
  home: boolean
  tool?: (typeof siliconTools)[number]
  componentId: string | null
}

export function Laboratory({ home, tool, componentId }: Props) {
  const [selection, select] = useState<Summary[]>([])
  const [draft, edit] = useState<Draft>()
  const { width, measure } = usePlotWidth()
  const reserved = tool?.name === "Evaluate"
  const { data: plans, error } = useRequest<Plans>(tool && !reserved ? "laboratory" : null)
  const { data: component, error: unavailable } = useRequest<Entry>(
    componentId && !reserved ? "library/" + encodeURIComponent(componentId) : null,
  )

  // Consume a Library selection once, after the user chooses a tool.
  useEffect(() => {
    if (!component?.runnable || !tool) return
    if (tool.name === "Compare") select([component])
    else
      edit(current => {
        if (!current?.nodes.length) {
          return {
            nodes: [{ identifier: "layer_1", operator: component.identifier, input: "input" }],
            extras: [component],
          }
        }
        if (current.extras.some(item => item.identifier === component.identifier)) return current
        return { ...current, extras: [...current.extras, component] }
      })
    go(tool.href, true)
  }, [component, tool])

  if (!home && !tool) return null
  if (reserved) return <Reserved section={tool} parent={silicon} />
  if (error || unavailable || (component && !component.runnable)) {
    return (
      <>
        <BackLink href={tool ? silicon : "/laboratory"} />
        <p role="alert">{error ?? "This component is unavailable."}</p>
      </>
    )
  }
  if (componentId && !component) return <p role="status">Loading component…</p>
  if (!tool) return <SiliconHome component={component} />
  if (!plans || component) {
    return <p role="status">Loading laboratory…</p>
  }

  return (
    <section ref={measure} className="laboratory">
      <BackLink href={silicon} />
      <header className="lab-heading row spread wrap">
        <h1>{tool.name}</h1>
        <nav className="row switch" aria-label="Laboratory tools">
          {siliconTools.map(({ name, href }) => (
            <button key={name} aria-pressed={name === tool.name} onClick={() => go(href)}>
              {name}
            </button>
          ))}
        </nav>
      </header>
      {tool.name === "Compare" && (
        <Compare width={width} plans={plans} items={selection} onChange={select} />
      )}
      {tool.name === "Build" && <Build width={width} plans={plans} draft={draft} onChange={edit} />}
    </section>
  )
}
