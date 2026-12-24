import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../utils/motion'

/** Menandai elemen begitu pertama kali terlihat. Langsung true bila gerakan dikurangi, saat mencetak, atau tanpa IntersectionObserver. */
export function useInView<T extends Element>(rootMargin = '0px 0px -12% 0px') {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined' || prefersReducedMotion())

  useEffect(() => {
    const element = ref.current
    if (inView || !element) return
    const show = () => setInView(true)
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) show() }, { rootMargin })
    observer.observe(element)
    window.addEventListener('beforeprint', show)
    return () => { observer.disconnect(); window.removeEventListener('beforeprint', show) }
  }, [inView, rootMargin])

  return [ref, inView] as const
}
