/** true bila pengguna meminta gerakan dikurangi pada perangkatnya. */
export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Animasi bawaan batang grafik: tumbuh dari garis dasar. */
export const barMotion = () => ({ isAnimationActive: !prefersReducedMotion(), animationDuration: 900, animationEasing: 'ease-out' as const })
