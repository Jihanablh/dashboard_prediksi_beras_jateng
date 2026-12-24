import type { LucideIcon } from 'lucide-react'

export type Note = { icon: LucideIcon; title: string; text: string }

/** Catatan pendek dalam kartu: satu ikon, satu judul, satu penjelasan. */
export function NoteGrid({ items }: { items: readonly Note[] }) {
  return <ul className="note-grid">{items.map(({ icon: Icon, title, text }) => <li key={title}><Icon size={21} aria-hidden="true" /><h3>{title}</h3><p>{text}</p></li>)}</ul>
}
