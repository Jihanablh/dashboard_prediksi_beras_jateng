import { Info } from 'lucide-react'
import { useId } from 'react'

export function InfoTip({ text, label = 'Informasi' }: { text: string; label?: string }) {
  const id = useId()
  return (
    <span className="tooltip-wrap">
      <button type="button" className="icon-button tooltip-trigger" aria-label={label} aria-describedby={id}><Info size={16} /></button>
      <span role="tooltip" id={id} className="tooltip-content">{text}</span>
    </span>
  )
}
