const symbols = {
  home: (
    <>
      <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.3" />
      <rect x="14" y="3.5" width="6.5" height="6.5" rx="1.3" />
      <rect x="3.5" y="14" width="6.5" height="6.5" rx="1.3" />
      <rect x="14" y="14" width="6.5" height="6.5" rx="1.3" />
    </>
  ),
  biological: (
    <path d="M9 3c0 10 12 3 12 12M3 9c9 0 2 12 12 12M4 20c12 0 0-16 16-16 M7 15l2 2M15 7l2 2 M5 19l-1-1 M19 5l-1-1" />
  ),
  ontology: (
    <>
      <circle cx="12" cy="5" r="2.8" />
      <circle cx="5" cy="18" r="2.8" />
      <circle cx="19" cy="18" r="2.8" />
      <path d="M10.5 7.5l-4 8 M13.5 7.5l4 8M8 18h8" />
    </>
  ),
  chevron: <path d="M9 5l7 7-7 7" />,
  link: (
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19" />
  ),
  folder: (
    <path d="M2 7V5a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z M2 10h20" />
  ),
  function: <path d="M5 20c4 1 5-3 6-8s1-9 6-8M7 10h9M16 14l5 6m0-6-5 6" />,
}

const paths = {
  standards: "M5 3h9l5 5v13H5zM14 3v5h5M8 12h8M8 16h5",
  hardware: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3",
  search: "M17 17l4.5 4.5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0",
  close: "M6 6l12 12M6 18L18 6",
  add: "M4 12h16M12 4v16",
  left: "M19 12H5m6-6-6 6 6 6",
  right: "M5 12h14m-6-6 6 6-6 6",
  down: "M6 9l6 6 6-6",
  play: "M6 4l13 8-13 8z",
  pause: "M7 5h2v14H7zM15 5h2v14h-2z",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  collapse: "M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6",
  check: "M4 12l5 5 11-11",
  layers: "M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5",
  drag: "M8 5h.1m7.9 0h.1M8 12h.1m7.9 0h.1M8 19h.1m7.9 0h.1",
  arrow: "M5 19 19 5M6 5h13v13",
  shuffle: "M3 6h3c5 0 6 12 12 12h3M3 18h3c2 0 3-2 4-4m4-5c1-2 2-3 4-3h3m-3-3 3 3-3 3m0 6 3 3-3 3",
}

export type IconName = keyof typeof paths | keyof typeof symbols

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="icon"
      strokeWidth={name === "drag" ? 4 : 1.7}
    >
      {name in symbols ? (
        symbols[name as keyof typeof symbols]
      ) : (
        <path d={paths[name as keyof typeof paths]} />
      )}
    </svg>
  )
}
