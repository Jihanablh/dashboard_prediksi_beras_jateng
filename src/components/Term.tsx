import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { terms, type TermName } from '../data/terms'

const width = 300
const margin = 12

/** Istilah bergaris titik-titik. Penjelasannya muncul saat diarahkan, difokuskan, atau disentuh. */
export function Term({ name, children }: { name: TermName; children?: ReactNode }) {
  const button = useRef<HTMLButtonElement>(null)
  // Setelah diklik atau disentuh, penjelasan tetap terbuka sampai pengguna berpindah.
  const pinned = useRef(false)
  const [place, setPlace] = useState<{ left: number; top: number; above: boolean } | null>(null)
  const id = useId()
  const show = () => {
    const box = button.current?.getBoundingClientRect()
    if (!box) return
    const above = box.bottom + 170 > window.innerHeight && box.top > 170
    setPlace({ left: Math.max(margin, Math.min(box.left, window.innerWidth - Math.min(width, window.innerWidth - margin * 2) - margin)), top: above ? box.top - 8 : box.bottom + 8, above })
  }
  const hide = () => { pinned.current = false; setPlace(null) }
  const open = place !== null

  useEffect(() => {
    if (!open) return
    const hide = () => { pinned.current = false; setPlace(null) }
    const onPointer = (event: PointerEvent) => { if (!button.current?.contains(event.target as Node)) hide() }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') hide() }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
    }
  }, [open])

  return <>
    <button ref={button} type="button" className="term" aria-describedby={open ? id : undefined} onMouseEnter={show} onMouseLeave={() => { if (!pinned.current) hide() }} onFocus={show} onBlur={hide} onClick={() => { pinned.current = true; show() }}>{children ?? name}</button>
    {place && createPortal(<span role="tooltip" id={id} className={`term-tip ${place.above ? 'is-above' : ''}`} style={{ left: place.left, top: place.top }}><strong>{name}</strong>{terms[name]}</span>, document.body)}
  </>
}
