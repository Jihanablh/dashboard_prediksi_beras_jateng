import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PageSize } from '../types/dashboard'

export function PaginationControls({ count, page, size, onPage, onSize, noun = 'wilayah' }: { count: number; page: number; size: PageSize; onPage: (page: number) => void; onSize: (size: PageSize) => void; noun?: string }) {
  const numericSize = size === 'all' ? count || 1 : Number(size)
  const pages = size === 'all' ? 1 : Math.max(1, Math.ceil(count / numericSize))
  const safePage = Math.min(page, pages)
  const start = count ? (safePage - 1) * numericSize + 1 : 0
  const end = count ? Math.min(count, safePage * numericSize) : 0
  return <div className="pagination-block">
    <label className="compact-field">Tampilkan<select aria-label="Tampilkan" value={size} onChange={(event) => onSize(event.target.value as PageSize)}><option value="10">10</option><option value="20">20</option><option value="all">Semua ({count})</option></select></label>
    <p>Menampilkan {start}–{end} dari {count} {noun}</p>
    {size !== 'all' && <div className="pagination-buttons"><button type="button" className="button ghost" disabled={safePage <= 1} onClick={() => onPage(safePage - 1)}><ChevronLeft size={17} />Sebelumnya</button><span>Halaman {safePage} dari {pages}</span><button type="button" className="button ghost" disabled={safePage >= pages} onClick={() => onPage(safePage + 1)}>Berikutnya<ChevronRight size={17} /></button></div>}
  </div>
}
