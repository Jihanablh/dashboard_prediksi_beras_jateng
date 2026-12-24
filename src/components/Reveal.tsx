import type { ReactNode } from 'react'
import { useInView } from '../hooks/useInView'

/** Memunculkan isi dengan halus saat pertama kali terlihat. */
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  return <div ref={ref} className={`reveal ${inView ? 'is-visible' : ''} ${className}`}>{children}</div>
}
