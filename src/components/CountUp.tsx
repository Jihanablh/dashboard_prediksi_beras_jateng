import { useEffect, useState } from 'react'
import { useInView } from '../hooks/useInView'
import { prefersReducedMotion } from '../utils/motion'

const duration = 1100

/** Angka yang menghitung naik satu kali, lalu berhenti tepat di nilai aslinya. */
export function CountUp({ value, format }: { value: number; format: (value: number) => string }) {
  const [ref, inView] = useInView<HTMLSpanElement>('0px')
  const [progress, setProgress] = useState(() => typeof IntersectionObserver === 'undefined' || prefersReducedMotion() ? 1 : 0)

  useEffect(() => {
    if (!inView || progress >= 1) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / duration)
      setProgress(1 - (1 - elapsed) ** 4)
      if (elapsed < 1) frame = window.requestAnimationFrame(tick)
      else setProgress(1)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
    // Hanya dimulai sekali ketika angka terlihat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView])

  return <span ref={ref} className="count-up">{format(progress >= 1 ? value : value * progress)}</span>
}
