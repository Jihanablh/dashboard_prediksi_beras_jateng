import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { MouseEvent } from 'react'
import type { PageSize } from '../types/dashboard'
import { getPageCount } from '../utils/dashboard'

/** Navigasi halaman selebar wadah: tombol di kedua ujung, posisi halaman di tengah. */
export function PaginationControls({ count, page, size, onPage }: { count: number; page: number; size: PageSize; onPage: (page: number) => void }) {
  const pages = getPageCount(count, size)
  if (pages <= 1) return null
  const go = (event: MouseEvent<HTMLButtonElement>, next: number) => {
    const list = event.currentTarget.closest('section')?.querySelector('.list-header')
    onPage(next)
    list?.scrollIntoView?.({ block: 'start' })
  }
  return <nav className="pagination" aria-label="Halaman">
    <button type="button" className="button ghost" disabled={page <= 1} onClick={(event) => go(event, page - 1)}><ChevronLeft size={17} aria-hidden="true" />Sebelumnya</button>
    <span>Halaman <strong>{page}</strong> dari {pages}</span>
    <button type="button" className="button ghost" disabled={page >= pages} onClick={(event) => go(event, page + 1)}>Berikutnya<ChevronRight size={17} aria-hidden="true" /></button>
  </nav>
}
