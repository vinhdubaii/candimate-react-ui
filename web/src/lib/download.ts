/** Saves a photo to the device. Falls back to opening it when the cross-origin fetch is blocked. */
export async function downloadPhoto(url: string, filename: string) {
  try {
    const blob = await fetch(url).then((r) => r.blob())
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  } catch {
    window.open(url, '_blank', 'noopener')
  }
}
