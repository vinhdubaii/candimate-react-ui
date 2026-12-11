/** Phones open the system share sheet, desktop copies the link. Returns a message to show, if any. */
export async function sharePin(path: string, title: string, native: boolean): Promise<string | null> {
  const url = window.location.origin + path
  if (native && navigator.share) {
    try {
      await navigator.share({ title, url })
      return null
    } catch (error) {
      if ((error as Error).name === 'AbortError') return null // the person closed the sheet
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'Đã sao chép liên kết'
  } catch {
    window.prompt('Sao chép liên kết này:', url)
    return null
  }
}
