import { ChevronDown } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'

type Props = {
  name: string
  /** Status yang pindah ke bawah nama wilayah pada layar kecil. */
  badge: ReactNode
  action: ReactNode
  details: readonly { label: ReactNode; value: ReactNode }[]
  columns: number
  children: ReactNode
}

/** Baris wilayah: kolom terpenting selalu tampil, rincian lain dibuka dengan menekan nama wilayah. */
export function RegionRow({ name, badge, action, details, columns, children }: Props) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return <>
    <tr className={open ? 'is-open' : ''}>
      <th scope="row"><button type="button" className="row-toggle" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen((value) => !value)}><ChevronDown size={17} aria-hidden="true" /><span>{name}</span></button><span className="narrow-only">{badge}</span></th>
      {children}
      <td className="wide-only">{badge}</td>
      <td className="wide-only">{action}</td>
    </tr>
    {open && <tr className="row-details" id={id}><td colSpan={columns}><dl>{details.map((item, index) => <div key={index}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl><div className="narrow-only">{action}</div></td></tr>}
  </>
}
