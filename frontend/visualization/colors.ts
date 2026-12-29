export const colors = [
  "#FF879D",
  "#61E6BF",
  "#F6C160",
  "#B7A1FF",
  "#FFB36F",
  "#5AD5F4",
  "#F493C3",
  "#BAE87B",
  "#EEDB78",
  "#8FACFF",
  "#F18D78",
  "#76DCD7",
  "#F46695",
  "#85DDB2",
  "#FFACBC",
  "#A5CDEE",
  "#E49A5C",
  "#83DE83",
  "#E9DFCC",
  "#CABAFE",
]

export function colorAt(position: number) {
  return colors[position % colors.length]!
}
