const paths = {
  search: "M17 17l4.5 4.5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0",
  close: "M6 6l12 12M6 18L18 6",
  add: "M4 12h16M12 4v16",
  left: "M19 12H5m6-6-6 6 6 6",
  right: "M5 12h14m-6-6 6 6-6 6",
  down: "M6 9l6 6 6-6",
  play: "M6 4l13 8-13 8z",
  pause: "M7 5h2v14H7zM15 5h2v14h-2z",
  reset: "M4 11a8 8 0 1 1 1 5M4 4v7h7",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  collapse: "M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6",
  check: "M4 12l5 5 11-11",
  layers: "M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5",
  drag: "M8 5h.1m7.9 0h.1M8 12h.1m7.9 0h.1M8 19h.1m7.9 0h.1",
  arrow: "M5 19 19 5M6 5h13v13",
  shuffle: "M3 6h3c5 0 6 12 12 12h3M3 18h3c2 0 3-2 4-4m4-5c1-2 2-3 4-3h3m-3-3 3 3-3 3m0 6 3 3-3 3",
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
      <path d={paths[name]} strokeWidth={name === "drag" ? 4 : 1.7} />
    </svg>
  )
}
