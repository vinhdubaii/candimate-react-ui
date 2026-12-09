/** Matches a photo name against a search: by text, or by number ("618" finds "Ảnh 618"). */
export function matchesName(name: string, q: string): boolean {
  const n = name.toLowerCase()
  if (n.includes(q)) return true
  const qNum = q.replace(/[^0-9]/g, '')
  if (!qNum) return false
  const nameNum = n.replace(/[^0-9]/g, '')
  return Boolean(nameNum) && (parseInt(nameNum, 10) === parseInt(qNum, 10) || nameNum.includes(qNum))
}
