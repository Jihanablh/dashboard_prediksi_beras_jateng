import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PageSize } from '../types/dashboard'
import { getPageCount } from '../utils/dashboard'

/** Pilihan jumlah baris dan rentang yang tampil. Diletakkan di kanan atas, sejajar dengan judul. */
export function PageSizeControl({ count, page, size, onSize, options = ['10', '20', 'all'] }: { count: number; page: number; size: PageSize; onSize: (size: PageSize) => void; options?: readonly PageSize[] }) {
  const step = size === 'all' ? count : Number(size)
  const start = count ? (page - 1) * step + 1 : 0
  return <div className="page-size">
    <label>Tampilkan<select aria-label="Tampilkan" value={size} onChange={(event) => onSize(event.target.value as PageSize)}>{options.map((item) => <option key={item} value={item}>{item === 'all' ? `Semua (${count})` : item}</option>)}</select></label>
    <p role="status">Menampilkan {start}–{Math.min(count, page * step)} dari {count} wilayah</p>
  </div>
}

/** Navigasi halaman selebar wadah: tombol di kedua ujung, posisi halaman di tengah. */
export function PaginationControls({ count, page, size, onPage }: { count: number; page: number; size: PageSize; onPage: (page: number) => void }) {
  const pages = getPageCount(count, size)
  if (pages <= 1) return null
  return <nav className="pagination" aria-label="Halaman">
    <button type="button" className="button ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={17} aria-hidden="true" />Sebelumnya</button>
    <span>Halaman <strong>{page}</strong> dari {pages}</span>
    <button type="button" className="button ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>Berikutnya<ChevronRight size={17} aria-hidden="true" /></button>
  </nav>
}
