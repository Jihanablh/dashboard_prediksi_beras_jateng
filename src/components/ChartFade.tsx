/** Isian area yang memudar ke bawah. Render di dalam grafik Recharts. */
export function ChartFade({ id, color }: { id: string; color: string }) {
  return <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.34} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
}
