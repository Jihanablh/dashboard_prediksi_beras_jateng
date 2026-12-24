import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { PageSize } from '../types/dashboard'
import type { ActiveFilter } from './FilterPopover'

type Props = {
  title: string
  description?: ReactNode
  filter: ReactNode
  active: readonly ActiveFilter[]
  count: number
  page: number
  size: PageSize
  sizes?: readonly PageSize[]
  onSize: (size: PageSize) => void
}

/** Kepala daftar yang sama di semua halaman: judul di kiri, tombol filter dan jumlah baris di kanan, filter aktif di bawah judul. */
export function ListHeader({ title, description, filter, active, count, page, size, sizes = ['10', '20', 'all'], onSize }: Props) {
  const step = size === 'all' ? count : Number(size)
  const start = count ? (page - 1) * step + 1 : 0
  return <header className="list-header">
    <div className="list-title"><h2>{title}</h2>{description && <p>{description}</p>}</div>
    <div className="list-tools">
      {filter}
      <label className="page-size">Tampilkan<select aria-label="Tampilkan" value={size} onChange={(event) => onSize(event.target.value as PageSize)}>{sizes.map((item) => <option key={item} value={item}>{item === 'all' ? `Semua (${count})` : item}</option>)}</select></label>
    </div>
    {active.length > 0 && <div className="filter-chips">{active.map((item) => <button type="button" className="filter-chip" key={item.label} aria-label={`Hapus filter ${item.label}`} onClick={item.clear}>{item.label}<X size={14} aria-hidden="true" /></button>)}</div>}
    <p className="list-range" role="status">Menampilkan {start}–{Math.min(count, page * step)} dari {count} wilayah</p>
  </header>
}
