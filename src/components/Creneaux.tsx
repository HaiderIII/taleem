import { CRENEAUX, ecrireCreneaux, lireCreneaux, type Creneau } from '../../shared/scolaire'

/**
 * Les créneaux du dimanche d'un élève : un bouton par créneau, à activer ou non. Plusieurs
 * possibles (un élève qui vient le matin et l'après-midi). La valeur est « g1,g3 » ou null.
 */
export default function ChoixCreneaux({ value, onChange, desactive = false }: {
  value: string | null | undefined; onChange: (v: string | null) => void; desactive?: boolean
}) {
  const choisis = lireCreneaux(value)
  return (
    <div role="group" aria-label="Ses créneaux le dimanche" className="grid grid-cols-3 gap-2 sm:flex">
      {(Object.keys(CRENEAUX) as Creneau[]).map(c => {
        const oui = choisis.includes(c)
        return (
          <button key={c} type="button" aria-pressed={oui} disabled={desactive}
            onClick={() => onChange(ecrireCreneaux(oui ? choisis.filter(x => x !== c) : [...choisis, c]))}
            className={`min-h-[44px] rounded-lg border-2 px-3 text-body-sm font-semibold transition-colors duration-court ${oui ? 'border-accent bg-accent/10 text-accent' : 'border-line/20 bg-card text-muted'}`}>
            {oui ? '✓ ' : ''}{CRENEAUX[c].label}
          </button>
        )
      })}
    </div>
  )
}
