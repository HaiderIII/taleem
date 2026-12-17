import { useMemo } from 'react'

const COULEURS = ['#E0263C', '#1F6FEB', '#F7B500', '#16A34A', '#FFFFFF']

/** Une pluie de confettis (CSS seul, coupée si l'appareil demande moins d'animations). */
export default function Confettis({ n = 70 }: { n?: number }) {
  const l = useMemo(() => [...Array(n)].map((_, i) => ({
    left: `${Math.random() * 100}%`, couleur: COULEURS[i % COULEURS.length],
    duree: 2.4 + Math.random() * 2.2, delai: Math.random() * 1.2, tourne: Math.random() > 0.5,
  })), [n])
  return <div aria-hidden>{l.map((c, i) => (
    <span key={i} className="confetti" style={{ left: c.left, background: c.couleur, animationDuration: `${c.duree}s`, animationDelay: `${c.delai}s`, borderRadius: c.tourne ? '50%' : undefined }} />
  ))}</div>
}
