import { Search } from 'lucide-react'

type Option = string | { value: string; label: string }

export function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: readonly Option[]; onChange: (value: string) => void }) {
  return <label>{label}<select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((item) => { const option = typeof item === 'string' ? { value: item, label: item } : item; return <option key={option.value} value={option.value}>{option.label}</option> })}</select></label>
}

export function SearchField({ label = 'Cari wilayah', value, placeholder = 'Contoh: Semarang', onChange }: { label?: string; value: string; placeholder?: string; onChange: (value: string) => void }) {
  return <label className="search-field"><span>{label}</span><div><Search size={18} aria-hidden="true" /><input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></div></label>
}
