import type { ReactNode } from 'react'

/** Tabel lebar yang bisa digeser, dengan petunjuk geser pada layar kecil. */
export function ScrollTable({ label, children, tall = false }: { label: string; children: ReactNode; tall?: boolean }) {
  return <>
    <p className="scroll-hint" aria-hidden="true">Geser tabel ke samping untuk melihat kolom lain →</p>
    <div className={`table-wrap ${tall ? 'all-rows' : ''}`} role="region" aria-label={label} tabIndex={0}>{children}</div>
  </>
}
