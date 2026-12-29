import { useState } from "react"
import { type Page, type Plans, type Summary, useRequest } from "../client"
import { LabPath } from "../components/Sections"
import { usePlotWidth } from "../visualization/FunctionCurve"
import { Build } from "./Build"
import { Compare } from "./Compare"
import { Evaluate } from "./Evaluate"
import type { Draft } from "./useComposition"

export const modes = ["Compare", "Build", "Evaluate"] as const
type Mode = (typeof modes)[number]

type Props = {
  selected?: Summary[]
  onSelect: (items: Summary[]) => void
  mode?: Mode
  onMode: (mode: Mode) => void
}

export function Laboratory({ selected, onSelect, mode, onMode }: Props) {
  const [draft, edit] = useState<Draft>()
  const { width, measure } = usePlotWidth()
  const { data: plans, error } = useRequest<Plans>(mode ? "laboratory" : null)
  const initial = useRequest<Page>(
    mode === "Compare" && !selected ? "library?runnable=true&limit=1" : null,
  )

  if (!mode) return null
  if (error || initial.error) return <p role="alert">{error ?? initial.error}</p>
  if (!plans) return <p role="status">Loading laboratory…</p>
  const comparison = selected ?? initial.data?.items
  return (
    <section ref={measure} className="laboratory">
      <LabPath />
      <header className="lab-heading row spread wrap">
        <h1>Silicon Laboratory</h1>
        <nav className="row switch" aria-label="Laboratory tools">
          {modes.map(name => (
            <button key={name} aria-pressed={name === mode} onClick={() => onMode(name)}>
              {name}
            </button>
          ))}
        </nav>
      </header>
      {mode === "Compare" && comparison && (
        <Compare width={width} plans={plans} items={comparison} onChange={onSelect} />
      )}
      {mode === "Build" && <Build width={width} plans={plans} draft={draft} onChange={edit} />}
      {mode === "Evaluate" && <Evaluate plans={plans} />}
    </section>
  )
}
