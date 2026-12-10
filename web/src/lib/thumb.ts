// Photo links are Cloudinary URLs asking for an 800px-wide copy (…/upload/…w_800/…).
// The grid shows columns a few hundred pixels wide, so it asks for a smaller copy.
const W800 = /(\/image\/upload\/(?:[^/]*,)?)w_800(?=[,/])/

/** The same photo at another width. Links that aren't in that form are returned unchanged. */
export const thumbUrl = (url: string, width: number): string => url.replace(W800, `$1w_${width}`)

/** `srcset` with the small copy and, for sharp or wide screens, the 800px one. */
export function thumbSrcSet(url: string): string | undefined {
  const small = thumbUrl(url, 400)
  return small === url ? undefined : `${small} 400w, ${url} 800w`
}
