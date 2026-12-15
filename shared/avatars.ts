/**
 * Les images de profil du quiz : un animal et un accessoire, dessins OpenMoji (CC BY-SA 4.0,
 * public/avatars). Pas de cochon ni de chien, pour ne gêner personne.
 * Une valeur s'écrit « lion » ou « lion+couronne ».
 */
export const ANIMAUX = {
  lion: { nom: 'Lion', fichier: '1F981' }, chat: { nom: 'Chat', fichier: '1F431' }, pingouin: { nom: 'Pingouin', fichier: '1F427' },
  panda: { nom: 'Panda', fichier: '1F43C' }, renard: { nom: 'Renard', fichier: '1F98A' }, hibou: { nom: 'Hibou', fichier: '1F989' },
  lapin: { nom: 'Lapin', fichier: '1F430' }, ours: { nom: 'Ours', fichier: '1F43B' }, tigre: { nom: 'Tigre', fichier: '1F42F' },
  koala: { nom: 'Koala', fichier: '1F428' }, grenouille: { nom: 'Grenouille', fichier: '1F438' }, licorne: { nom: 'Licorne', fichier: '1F984' },
  singe: { nom: 'Singe', fichier: '1F435' }, vache: { nom: 'Vache', fichier: '1F42E' }, cheval: { nom: 'Cheval', fichier: '1F434' },
  souris: { nom: 'Souris', fichier: '1F42D' }, poussin: { nom: 'Poussin', fichier: '1F425' },
} as const
export type Animal = keyof typeof ANIMAUX

/** Les accessoires : où les poser sur le dessin (en % de la case). */
export const ACCESSOIRES = {
  couronne:   { nom: 'Couronne', fichier: '1F451', place: 'chapeau' },
  casquette:  { nom: 'Casquette', fichier: '1F9E2', place: 'chapeau' },
  diplome:    { nom: 'Chapeau de diplômé', fichier: '1F393', place: 'chapeau' },
  hautforme:  { nom: 'Haut-de-forme', fichier: '1F3A9', place: 'chapeau' },
  lunettes:   { nom: 'Lunettes de soleil', fichier: '1F576', place: 'yeux' },
  noeud:      { nom: 'Nœud', fichier: '1F380', place: 'cou' },
} as const
export type Accessoire = keyof typeof ACCESSOIRES

export interface Avatar { animal: Animal; accessoire: Accessoire | null }

export function lireAvatar(v: unknown): Avatar | null {
  const [a, b] = String(v ?? '').split('+')
  if (!(a in ANIMAUX)) return null
  return { animal: a as Animal, accessoire: b && b in ACCESSOIRES ? b as Accessoire : null }
}
export const ecrireAvatar = (a: Avatar) => a.accessoire ? `${a.animal}+${a.accessoire}` : a.animal

/** Un avatar au hasard, d'un animal pas encore pris dans la partie si possible ; un accessoire une fois sur deux. */
export function avatarHasard(pris: string[] = [], hasard = Math.random): string {
  const dejaAnimaux = new Set(pris.map(p => p.split('+')[0]))
  const libres = (Object.keys(ANIMAUX) as Animal[]).filter(a => !dejaAnimaux.has(a))
  const l = libres.length ? libres : Object.keys(ANIMAUX) as Animal[]
  const acc = Object.keys(ACCESSOIRES) as Accessoire[]
  return ecrireAvatar({ animal: l[Math.floor(hasard() * l.length)], accessoire: hasard() < 0.5 ? acc[Math.floor(hasard() * acc.length)] : null })
}
