import { CLASSES } from './scolaire'

/**
 * « Le bon sens » : un mot, trois définitions, une seule bonne. Tout est déterministe : le même
 * jour, les mêmes élèves donnent la même planche (on peut la réimprimer), sans appel à Claude.
 * Seulement les langues (choix de Faiz, 22/12) : les notions de cours ont déjà le quiz et les fiches.
 */
export const MATIERES_BON_SENS = { anglais: 'Anglais', espagnol: 'Espagnol', allemand: 'Allemand' } as const
export type MatiereBonSens = keyof typeof MATIERES_BON_SENS
export const estMatiereBonSens = (m: unknown): m is MatiereBonSens => typeof m === 'string' && m in MATIERES_BON_SENS

export interface MotBonSens { id: string; mot: string; matiere: MatiereBonSens; classe: string; bonne: string; fausse1: string; fausse2: string; exemple: string }
export interface EleveBonSens { id: string; classe: string; niveau: string; matieres: string[] }
export interface Carte { id: string; mot: string; matiere: MatiereBonSens; classe: string; choix: [string, string, string]; bonne: number; exemple: string }

const rang = (c: string) => CLASSES.indexOf(c as never)

/** Un nombre tiré d'un texte (FNV-1a) : le même texte donne toujours le même nombre. */
export function empreinte(t: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}

/** La classe dont on prend les mots : celle d'avant pour un élève en difficulté. */
export function classeVisee(e: EleveBonSens): string {
  const r = rang(e.classe)
  return e.niveau === 'difficulte' && r > 0 ? CLASSES[r - 1] : e.classe
}

/**
 * Les mots d'un élève : des langues de ses matières (l'anglais s'il n'en a aucune : on ne lui donne
 * jamais une langue qu'il n'apprend peut-être pas), de sa classe visée
 * ou de l'année d'avant (du vocabulaire qu'il doit connaître), pas déjà joués s'il en reste
 * assez, en alternant les langues. L'ordre vient de l'empreinte (graine + élève + mot).
 */
export function choisirMots(e: EleveBonSens, banque: MotBonSens[], dejaJoues: Set<string>, n: number, graine: string): MotBonSens[] {
  const vise = rang(classeVisee(e))
  const cochees = e.matieres.filter(estMatiereBonSens)
  const siennes: MatiereBonSens[] = cochees.length ? cochees : ['anglais']
  const candidats = banque.filter(m => { const r = rang(m.classe); return siennes.includes(m.matiere) && r >= 0 && r <= vise && r >= vise - 1 })
  const neufs = candidats.filter(m => !dejaJoues.has(m.id))
  const pool = neufs.length >= n ? neufs : candidats
  const ordre = (m: MotBonSens) => empreinte(`${graine}|${e.id}|${m.id}`)
  // Une file par matière, puis on pioche dans chacune à tour de rôle.
  const files = new Map<string, MotBonSens[]>()
  for (const m of [...pool].sort((a, b) => ordre(a) - ordre(b))) files.set(m.matiere, [...(files.get(m.matiere) ?? []), m])
  const matieres = [...files.keys()].sort((a, b) => empreinte(graine + a) - empreinte(graine + b))
  const choisis: MotBonSens[] = []
  while (choisis.length < n && [...files.values()].some(f => f.length)) {
    for (const m of matieres) { const f = files.get(m)!; if (f.length && choisis.length < n) choisis.push(f.shift()!) }
  }
  return choisis
}

/** La carte : les trois définitions dans un ordre tiré de l'empreinte, et la place de la bonne. */
export function carte(m: MotBonSens, graine: string): Carte {
  const d = [m.bonne, m.fausse1, m.fausse2]
  const ordre = [0, 1, 2].sort((a, b) => empreinte(`${graine}|${m.id}|${a}`) - empreinte(`${graine}|${m.id}|${b}`))
  return { id: m.id, mot: m.mot, matiere: m.matiere, classe: m.classe, choix: ordre.map(i => d[i]) as Carte['choix'], bonne: ordre.indexOf(0), exemple: m.exemple }
}
