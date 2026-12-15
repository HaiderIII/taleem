/**
 * Les images de profil du quiz : un animal dessiné pour Taleem (src/components/avatarDessins.tsx)
 * et jusqu'à trois accessoires, un par place (tête, yeux, cou). Pas de cochon ni de chien,
 * pour ne gêner personne. Une valeur s'écrit « lion », « lion+couronne » ou
 * « lion+couronne+lunettes+noeud ».
 */
export const ANIMAUX = {
  lion: { nom: 'Lion' }, chat: { nom: 'Chat' }, pingouin: { nom: 'Pingouin' },
  panda: { nom: 'Panda' }, renard: { nom: 'Renard' }, hibou: { nom: 'Hibou' },
  lapin: { nom: 'Lapin' }, ours: { nom: 'Ours' }, tigre: { nom: 'Tigre' },
  koala: { nom: 'Koala' }, grenouille: { nom: 'Grenouille' }, licorne: { nom: 'Licorne' },
  singe: { nom: 'Singe' }, vache: { nom: 'Vache' }, cheval: { nom: 'Cheval' },
  souris: { nom: 'Souris' }, poussin: { nom: 'Poussin' },
} as const
export type Animal = keyof typeof ANIMAUX

export const PLACES = { tete: 'Sur la tête', yeux: 'Sur les yeux', cou: 'Autour du cou' } as const
export type Place = keyof typeof PLACES

export const ACCESSOIRES = {
  couronne:  { nom: 'Couronne', place: 'tete' },
  hautforme: { nom: 'Haut-de-forme', place: 'tete' },
  diplome:   { nom: 'Chapeau de diplômé', place: 'tete' },
  casquette: { nom: 'Casquette', place: 'tete' },
  bonnet:    { nom: 'Bonnet', place: 'tete' },
  casque:    { nom: 'Casque audio', place: 'tete' },
  lunettes:  { nom: 'Lunettes de soleil', place: 'yeux' },
  rondes:    { nom: 'Lunettes rondes', place: 'yeux' },
  noeud:     { nom: 'Nœud papillon', place: 'cou' },
  echarpe:   { nom: 'Écharpe', place: 'cou' },
  medaille:  { nom: 'Médaille', place: 'cou' },
} as const satisfies Record<string, { nom: string; place: Place }>
export type Accessoire = keyof typeof ACCESSOIRES

export type Avatar = { animal: Animal } & Record<Place, Accessoire | null>

const estAccessoire = (x: string): x is Accessoire => Object.prototype.hasOwnProperty.call(ACCESSOIRES, x)

/** Lit une valeur ; un accessoire inconnu ou une place déjà prise est ignoré. */
export function lireAvatar(v: unknown): Avatar | null {
  const [a, ...reste] = String(v ?? '').split('+')
  if (!Object.prototype.hasOwnProperty.call(ANIMAUX, a)) return null
  const r: Avatar = { animal: a as Animal, tete: null, yeux: null, cou: null }
  for (const x of reste) if (estAccessoire(x) && !r[ACCESSOIRES[x].place]) r[ACCESSOIRES[x].place] = x
  return r
}
export const ecrireAvatar = (a: Avatar) => [a.animal, a.tete, a.yeux, a.cou].filter(Boolean).join('+')

export const accessoiresDe = (p: Place) => (Object.keys(ACCESSOIRES) as Accessoire[]).filter(x => ACCESSOIRES[x].place === p)

/** Un avatar au hasard, d'un animal pas encore pris dans la partie si possible, avec quelques accessoires. */
export function avatarHasard(pris: string[] = [], hasard = Math.random): string {
  const dejaAnimaux = new Set(pris.map(p => p.split('+')[0]))
  const libres = (Object.keys(ANIMAUX) as Animal[]).filter(a => !dejaAnimaux.has(a))
  const l = libres.length ? libres : Object.keys(ANIMAUX) as Animal[]
  const un = (p: Place, chance: number) => { const c = accessoiresDe(p); return hasard() < chance ? c[Math.floor(hasard() * c.length)] : null }
  return ecrireAvatar({ animal: l[Math.floor(hasard() * l.length)], tete: un('tete', 0.5), yeux: un('yeux', 0.25), cou: un('cou', 0.3) })
}
