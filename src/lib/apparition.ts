import { useEffect } from 'react'

/**
 * Apparition au défilement, comme sur le site Fineec : les éléments `.apparait`
 * montent doucement quand ils entrent à l'écran, y compris ceux qui arrivent après le
 * chargement des données (MutationObserver). Sans IntersectionObserver ou avec
 * « réduire les animations », rien ne bouge et tout reste visible.
 */
export function useApparition() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    document.documentElement.classList.add('js-apparition')
    const io = new IntersectionObserver(entrees => {
      for (const e of entrees) if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target) }
    }, { rootMargin: '0px 0px -40px 0px' })
    const suivre = () => document.querySelectorAll('.apparait:not(.vu):not([data-suivi])').forEach(el => {
      el.setAttribute('data-suivi', '')
      io.observe(el)
    })
    suivre()
    const mo = new MutationObserver(suivre)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect(); document.documentElement.classList.remove('js-apparition') }
  }, [])
}
