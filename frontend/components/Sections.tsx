import { useEffect, useRef, useState } from "react"
import { categoryUrl, heading } from "../library/catalog"
import { Link } from "../library/navigation"
import { Icon, type IconName } from "./Icon"
import { SectionArt, type Motif } from "./SectionArt"

type Section = {
  name: string
  href: string
  motif: Motif
  caption: string
}

function category(path: string, icon: IconName, motif: Motif, caption: string) {
  return { path, icon, motif, caption, name: heading(path), href: categoryUrl(path) }
}

export const libraryGroups = [
  {
    name: "Knowledge",
    layout: "cards",
    icon: "layers",
    sections: [
      category("general", "layers", "surface", "AI concepts, operators, and models"),
      category("biological", "biological", "cell", "Models and methods in biology"),
    ],
  },
  {
    name: "Reference",
    layout: "list",
    icon: "ontology",
    sections: [
      category("ontology", "ontology", "tree", "Terms and relationships in biology and computing"),
    ],
  },
] as const

export const silicon = "/laboratory/silicon"
export const labSections: Section[] = [
  {
    name: "Programmable-Life",
    href: "/laboratory/programmable-life",
    motif: "orbit",
    caption: "Stay tuned.",
  },
  {
    name: "Carbon Laboratory",
    href: "/laboratory/carbon",
    motif: "carbon",
    caption: "Stay tuned.",
  },
  {
    name: "Silicon Laboratory",
    href: silicon,
    motif: "chip",
    caption: "Compare, build, and evaluate",
  },
]

function SectionLink({ section, layout }: { section: Section; layout?: "cards" | "list" }) {
  const Title = layout ? "h3" : "h2"
  return (
    <Link href={section.href} className={"section-card " + section.motif} aria-label={section.name}>
      <SectionArt motif={section.motif} />
      <Icon name={layout === "list" ? "right" : "arrow"} />
      <div>
        <Title className="section-name">{section.name}</Title>
        <p>{section.caption}</p>
      </div>
    </Link>
  )
}

export function LibrarySections() {
  return (
    <nav aria-label="Library sections" className="library-sections">
      {libraryGroups.map(group => (
        <section key={group.name} className={"library-" + group.layout} aria-label={group.name}>
          <h2>
            <Icon name={group.icon} />
            {group.name}
          </h2>
          <div className="section-grid">
            {group.sections.map(section => (
              <SectionLink key={section.href} section={section} layout={group.layout} />
            ))}
          </div>
        </section>
      ))}
    </nav>
  )
}

export function LaboratoryHome() {
  return (
    <>
      <section className="library-hero lab-hero">
        <SectionArt motif="wave" />
        <h1>Laboratory</h1>
      </section>
      <nav aria-label="Laboratory sections" className="section-grid">
        {labSections.map(section => (
          <SectionLink key={section.href} section={section} />
        ))}
      </nav>
    </>
  )
}

export function LabPath() {
  return (
    <Link className="lab-back" href="/laboratory">
      <Icon name="left" /> Laboratory
    </Link>
  )
}

export function Reserved({ section }: { section: Section }) {
  return (
    <>
      <LabPath />
      <section className={"reserved " + section.motif}>
        <SectionArt motif={section.motif} />
        <h1>{section.name}</h1>
        <p>Stay tuned.</p>
      </section>
    </>
  )
}

function Workspace({
  name,
  groups,
  active,
}: {
  name: string
  groups: readonly { name?: string; sections: readonly Section[] }[]
  active: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = name.toLowerCase()
  useEffect(() => {
    if (!expanded) return
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setExpanded(false)
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [expanded])
  return (
    <div
      className="workspace"
      ref={root}
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(false)
      }}
      onKeyDown={e => {
        if (e.key === "Escape" && expanded) {
          setExpanded(false)
          trigger.current?.focus()
        }
      }}
      onClick={e => {
        if ((e.target as Element).closest("a")) setExpanded(false)
      }}
    >
      <Link href={"/" + id} aria-current={active ? "page" : undefined}>
        {name}
      </Link>
      <button
        type="button"
        ref={trigger}
        aria-label={name + " sections"}
        aria-controls={id + "-sections"}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        onKeyDown={e => {
          if (e.key === "ArrowDown") {
            e.preventDefault()
            setExpanded(true)
            requestAnimationFrame(() =>
              root.current?.querySelector<HTMLAnchorElement>(".workspace-menu a")?.focus(),
            )
          }
        }}
      >
        <Icon name="down" />
      </button>
      <div className="workspace-menu" id={id + "-sections"} hidden={!expanded}>
        {groups.map(group => (
          <div key={group.name ?? name} className="menu-group">
            {group.name && <div className="group-label">{group.name}</div>}
            {group.sections.map(section => (
              <Link key={section.href} href={section.href} className={section.motif}>
                <span /> {section.name}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function Workspaces({ lab }: { lab: boolean }) {
  return (
    <nav className="row" aria-label="Workspace">
      <Workspace name="Library" groups={libraryGroups} active={!lab} />
      <Workspace name="Laboratory" groups={[{ sections: labSections }]} active={lab} />
    </nav>
  )
}
