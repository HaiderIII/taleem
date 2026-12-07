import { useEffect } from 'react'

/**
 * Apparition au défilement, comme sur le site Fineec : les éléments `.apparait`
 * montent doucement quand ils entrent à l'écran. Sans IntersectionObserver ou avec
 * « réduire les animations », rien ne bouge et tout reste visible.
 */
export function useApparition(dependance: unknown) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    document.documentElement.classList.add('js-apparition')
    const obs = new IntersectionObserver(entrees => {
      for (const e of entrees) if (e.isIntersecting) { e.target.classList.add('vu'); obs.unobserve(e.target) }
    }, { rootMargin: '0px 0px -40px 0px' })
    document.querySelectorAll('.apparait:not(.vu)').forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [dependance])
}
