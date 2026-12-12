import type { ReactNode } from 'react'

export function ChartShell({ title, description, summary, children, className = '' }: { title: string; description?: string; summary: string; children: ReactNode; className?: string }) {
  return (
    <section className={`panel chart-panel ${className}`}>
      <header className="panel-header"><div><h2>{title}</h2>{description && <p>{description}</p>}</div></header>
      <div className="chart-area" aria-hidden="true">{children}</div>
      <p className="sr-only">Ringkasan grafik: {summary}</p>
    </section>
  )
}
