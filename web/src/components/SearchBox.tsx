import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { SearchField } from 'glisse'

/**
 * The search field. Its text lives in the URL (/search?q=...) so results can be linked and the Back
 * button works, but the field keeps its own copy while typing so IME composition (Telex, VNI) isn't disturbed.
 */
export function SearchBox({ autoFocus = false }: { autoFocus?: boolean }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const [value, setValue] = useState(q)
  const typed = useRef(q) // the last text this field put in the URL

  // The URL changed from somewhere else (a link, Back, leaving /search): follow it.
  useEffect(() => {
    if (q !== typed.current) {
      typed.current = q
      setValue(q)
    }
  }, [q])

  function onChange(next: string) {
    setValue(next)
    typed.current = next
    const url = next ? `/search?q=${encodeURIComponent(next)}` : '/search'
    // the first keystroke from another page is a new history entry; the rest refine it
    navigate(url, { replace: pathname === '/search' })
  }

  return (
    <div className="searchbox">
      <SearchField
        aria-label="Tìm ảnh theo tên"
        placeholder="Tìm kiếm"
        value={value}
        onValueChange={onChange}
        autoFocus={autoFocus}
        autoComplete="off"
      />
    </div>
  )
}
