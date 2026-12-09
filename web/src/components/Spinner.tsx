/** Plain CSS spinner (the glisse one is glass, and glass is kept to the search field and tab bar). */
export function Spinner({ label = 'Đang tải' }: { label?: string }) {
  return <span className="spinner" role="status" aria-label={label} />
}
