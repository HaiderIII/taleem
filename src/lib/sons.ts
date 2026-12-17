/**
 * Les sons du quiz, fabriqués par le navigateur (Web Audio) : aucun fichier à charger.
 * Le navigateur n'autorise le son qu'après un geste : deverrouiller() au premier appui.
 * Coupés d'un bouton (« taleem.quiz.son » dans le téléphone ou l'ordinateur).
 */
const CLE = 'taleem.quiz.son'
let ctx: AudioContext | null = null

export const sonActif = () => { try { return localStorage.getItem(CLE) !== '0' } catch { return true } }
export const changerSon = (oui: boolean) => { try { localStorage.setItem(CLE, oui ? '1' : '0') } catch { /* rien */ } }
export function deverrouiller() {
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume() } catch { /* pas de son */ }
}

function note(freq: number, debut: number, duree: number, type: OscillatorType = 'sine', volume = 0.2) {
  if (!ctx || !sonActif()) return
  const t = ctx.currentTime + debut
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  o.connect(g).connect(ctx.destination)
  o.start(t); o.stop(t + duree + 0.05)
}

export const sons = {
  /** Une seconde du décompte : plus aigu et plus fort sur les 3 dernières. */
  tic: (s: number) => s <= 3 ? note(988, 0, 0.14, 'square', 0.16) : note(660, 0, 0.07, 'square', 0.08),
  /** Le temps est écoulé. */
  buzzer: () => { note(150, 0, 0.7, 'sawtooth', 0.22); note(113, 0, 0.7, 'sawtooth', 0.18) },
  /** La bonne réponse apparaît. */
  revelation: () => [523, 659, 784].forEach((f, i) => note(f, i * 0.09, 0.3, 'triangle', 0.16)),
  /** Le roulement avant le podium. */
  roulement: (secondes: number) => { for (let i = 0; i < secondes * 14; i++) note(i % 2 ? 98 : 110, i / 14, 0.07, 'triangle', 0.06 + (i / (secondes * 14)) * 0.1) },
  /** Une marche du podium apparaît. */
  marche: () => note(392, 0, 0.25, 'triangle', 0.18),
  /** La première place. */
  fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * 0.12, i >= 4 ? 0.6 : 0.18, 'triangle', 0.2)),
  /** Sur le téléphone de l'élève. */
  bonne: () => [784, 1175].forEach((f, i) => note(f, i * 0.1, 0.25, 'triangle', 0.16)),
  mauvaise: () => note(196, 0, 0.35, 'sawtooth', 0.1),
}
