import { SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export type ActiveFilter = { label: string; clear: () => void }

/** Satu tombol filter yang membuka popup. Pilihan langsung diterapkan, dan yang aktif tampil sebagai label yang bisa dihapus. */
export function FilterPopover({ active, resultCount, onReset, children }: { active: readonly ActiveFilter[]; resultCount: number; onReset: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    panel.current?.querySelector<HTMLElement>('select, input')?.focus({ preventScroll: true })
    const onPointer = (event: PointerEvent) => { if (!panel.current?.contains(event.target as Node) && !trigger.current?.contains(event.target as Node)) setOpen(false) }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() } }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onPointer); document.removeEventListener('keydown', onKey) }
  }, [open])

  const close = () => { setOpen(false); trigger.current?.focus() }

  return <div className="filter-bar" ref={root}>
    <div className="filter-anchor">
      <button ref={trigger} type="button" className="button secondary filter-trigger" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen((value) => !value)}>
        <SlidersHorizontal size={17} aria-hidden="true" />Filter{active.length > 0 && <b aria-label={`${active.length} filter aktif`}>{active.length}</b>}
      </button>
      {open && <div className="filter-backdrop" aria-hidden="true" />}
      {open && <div ref={panel} id={id} className="filter-popover" role="dialog" aria-label="Filter">
        <header><h2>Filter</h2><button type="button" className="icon-button" aria-label="Tutup filter" onClick={close}><X size={18} aria-hidden="true" /></button></header>
        <div className="filter-fields">{children}</div>
        <footer><button type="button" className="button ghost" onClick={onReset}>Reset filter</button><button type="button" className="button primary" onClick={close}>Lihat {resultCount} wilayah</button></footer>
      </div>}
    </div>
    {active.map((item) => <button type="button" className="filter-chip" key={item.label} aria-label={`Hapus filter ${item.label}`} onClick={item.clear}>{item.label}<X size={14} aria-hidden="true" /></button>)}
  </div>
}
