import { ChevronDown } from 'lucide-react'

/** Membuka atau meringkas daftar 35 wilayah agar halaman tidak terlalu panjang. */
export function ShowAllButton({ all, total = 35, onToggle }: { all: boolean; total?: number; onToggle: () => void }) {
  return <button type="button" className={`button ghost show-all ${all ? 'is-open' : ''}`} aria-expanded={all} onClick={onToggle}>{all ? 'Tampilkan lebih sedikit' : `Tampilkan semua ${total} wilayah`}<ChevronDown size={17} aria-hidden="true" /></button>
}
