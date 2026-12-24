const steps = [100, 250, 500, 1_000, 2_500, 5_000]

/** Batas dan garis skala bulat agar label sumbu harga tidak berulang. */
export const getPriceAxis = (values: readonly number[]) => {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const step = steps.find((item) => Math.ceil(max / item) - Math.floor(min / item) <= 6) ?? 5_000
  const start = Math.floor(min / step) * step
  const end = Math.max(start + step, Math.ceil(max / step) * step)
  return { domain: [start, end] as [number, number], ticks: Array.from({ length: Math.round((end - start) / step) + 1 }, (_, index) => start + index * step) }
}
