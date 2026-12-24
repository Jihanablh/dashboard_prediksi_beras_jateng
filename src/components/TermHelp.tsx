import { CircleHelp } from 'lucide-react'
import { terms } from '../data/terms'

export type Term = keyof typeof terms

export function TermHelp({ items }: { items: readonly Term[] }) {
  return <details className="term-help">
    <summary><CircleHelp size={18} aria-hidden="true" />Arti istilah di halaman ini<small>{items.join(', ')}</small></summary>
    <dl>{items.map((item) => <div key={item}><dt>{item}</dt><dd>{terms[item]}</dd></div>)}</dl>
  </details>
}
