import type { ReactNode } from 'react'
import type { Accessoire, Animal, Avatar } from '../../shared/avatars'

/**
 * Les animaux du quiz, dessinés pour Taleem dans un seul style (tête de face, épaules,
 * trait bleu nuit), et leurs accessoires. Chaque animal donne ses repères (dessus de la
 * tête, yeux, côtés, cou) : un chapeau se pose sur sa tête à sa taille, les lunettes
 * tombent sur ses yeux, le nœud sous son menton. Cadre : 100 × 100.
 */
const T = '#1d2433'

interface Reperes {
  /** Hauteur où pose un chapeau, et sa largeur. */
  haut: number; large: number
  /** Les yeux : hauteur, écart au centre, rayon. */
  yeux: number; ecart: number; oeil: number
  /** Demi-largeur de la tête à hauteur des yeux (branches des lunettes, casque). */
  cote: number
  /** Le haut du cou. */
  cou: number
}
const BASE: Reperes = { haut: 28, large: 46, yeux: 52, ecart: 11, oeil: 3.8, cote: 30, cou: 81 }

interface Dessin { corps: string; ventre?: string; reperes?: Partial<Reperes>; derriere?: ReactNode; tete: ReactNode; devant?: ReactNode }

/* ---------- morceaux communs ---------- */

/** Plusieurs formes réunies en une seule silhouette : un seul contour, pas de traits dedans. */
function Silhouette({ fill, children }: { fill: string; children: ReactNode }) {
  return <><g fill={fill} strokeWidth={4.4}>{children}</g><g fill={fill} stroke="none">{children}</g></>
}
function Yeux({ y = 52, ecart = 11, r = 3.8, blanc = false }: { y?: number; ecart?: number; r?: number; blanc?: boolean }) {
  return (
    <g stroke="none">
      {[-1, 1].map(s => (
        <g key={s}>
          {blanc && <circle cx={50 + s * ecart} cy={y} r={r + 1.6} fill="#fff" />}
          <circle cx={50 + s * ecart} cy={y} r={r} fill={T} />
          <circle cx={50 + s * ecart + r * 0.32} cy={y - r * 0.38} r={r * 0.36} fill="#fff" />
        </g>
      ))}
    </g>
  )
}
const Joues = ({ y = 63, ecart = 16 }: { y?: number; ecart?: number }) =>
  <g stroke="none" fill="#ff8fab" opacity={0.5}><ellipse cx={50 - ecart} cy={y} rx={4.6} ry={2.7} /><ellipse cx={50 + ecart} cy={y} rx={4.6} ry={2.7} /></g>
const Nez = ({ y = 59, fill = T, l = 4 }: { y?: number; fill?: string; l?: number }) =>
  <path d={`M${50 - l} ${y} Q50 ${y - 2} ${50 + l} ${y} Q${50 + l / 2} ${y + 4} 50 ${y + 4.4} Q${50 - l / 2} ${y + 4} ${50 - l} ${y} Z`} fill={fill} stroke="none" />
const Bouche = ({ y = 63.4 }: { y?: number }) =>
  <path d={`M50 ${y} v2.6 M45.4 ${y + 2.4} Q47.7 ${y + 5.2} 50 ${y + 2.6} Q52.3 ${y + 5.2} 54.6 ${y + 2.4}`} fill="none" strokeWidth={1.8} />
const Moustaches = ({ y = 64 }: { y?: number }) =>
  <g strokeWidth={1.3} opacity={0.65} fill="none"><path d={`M37 ${y} L21 ${y - 3} M37 ${y + 3} L21 ${y + 5} M63 ${y} L79 ${y - 3} M63 ${y + 3} L79 ${y + 5}`} /></g>
const Oreille = ({ x, y, r, fond, dedans }: { x: number; y: number; r: number; fond: string; dedans: string }) =>
  <><circle cx={x} cy={y} r={r} fill={fond} /><circle cx={x} cy={y + r * 0.1} r={r * 0.52} fill={dedans} stroke="none" /></>
/** Une oreille pointue (s = -1 à gauche, 1 à droite). */
const Pointe = ({ s, base, pointe, fond, dedans }: { s: number; base: number; pointe: [number, number]; fond: string; dedans: string }) => {
  const [px, py] = pointe
  const x = (v: number) => 50 + s * v
  return <>
    <path d={`M${x(28)} ${base + 10} L${x(px)} ${py} L${x(6)} ${base - 2} Z`} fill={fond} />
    <path d={`M${x(25)} ${base + 4} L${x(px - 1.5)} ${py + 8} L${x(12)} ${base} Z`} fill={dedans} stroke="none" />
  </>
}

/* ---------- les animaux ---------- */

const DESSINS: Record<Animal, Dessin> = {
  lion: {
    corps: '#f4b445', reperes: { haut: 33, large: 36, yeux: 51, ecart: 9.5, cote: 36, cou: 83 },
    derriere: <Silhouette fill="#c0692a">
      {[...Array(14)].map((_, i) => { const a = (i / 14) * Math.PI * 2; return <circle key={i} cx={50 + Math.cos(a) * 29} cy={51 + Math.sin(a) * 28} r={10.5} /> })}
      <circle cx={50} cy={51} r={30} />
    </Silhouette>,
    tete: <>
      <Oreille x={33} y={35} r={6.5} fond="#f4b445" dedans="#d98a2e" /><Oreille x={67} y={35} r={6.5} fond="#f4b445" dedans="#d98a2e" />
      <ellipse cx={50} cy={54} rx={23} ry={22} fill="#f4b445" />
      <g stroke="none" fill="#fde7b0"><ellipse cx={45} cy={63} rx={6.5} ry={5.2} /><ellipse cx={55} cy={63} rx={6.5} ry={5.2} /><ellipse cx={50} cy={69} rx={5} ry={3.4} /></g>
      <Yeux y={51} ecart={9.5} /><Nez y={57.5} fill="#8a4b22" /><Bouche y={62} /><Joues y={60} ecart={15} />
    </>,
  },
  chat: {
    corps: '#aab3c7', ventre: '#f4f1ee', reperes: { haut: 30, large: 40 },
    derriere: <><Pointe s={-1} base={34} pointe={[26, 12]} fond="#aab3c7" dedans="#f7b3c2" /><Pointe s={1} base={34} pointe={[26, 12]} fond="#aab3c7" dedans="#f7b3c2" /></>,
    tete: <>
      <ellipse cx={50} cy={55} rx={30} ry={26} fill="#aab3c7" />
      <g stroke="#7a8398" strokeWidth={2.4} fill="none"><path d="M50 30 v7 M43 31 l1.4 5.4 M57 31 l-1.4 5.4" /></g>
      <g stroke="none" fill="#f4f1ee"><ellipse cx={45.5} cy={64} rx={6.8} ry={5.2} /><ellipse cx={54.5} cy={64} rx={6.8} ry={5.2} /></g>
      <Yeux /><Nez y={59.5} fill="#f28aa0" l={3.4} /><Bouche y={63.6} /><Moustaches /><Joues ecart={19} />
    </>,
  },
  pingouin: {
    corps: '#2e3446', ventre: '#fff',
    tete: <>
      <ellipse cx={50} cy={53} rx={30} ry={28} fill="#2e3446" />
      <path d="M50 40 C44 31 27 35 28 52 C29 68 40 78 50 78 C60 78 71 68 72 52 C73 35 56 31 50 40 Z" fill="#fff" stroke="none" />
      <Yeux y={52} ecart={10} /><Joues y={62} ecart={15} />
      <path d="M43.5 59.5 Q50 55.5 56.5 59.5 Q50 67 43.5 59.5 Z" fill="#ff9f1c" strokeWidth={1.8} />
    </>,
  },
  panda: {
    corps: '#2e3446', ventre: '#fff',
    derriere: <><circle cx={27} cy={32} r={9.5} fill="#2e3446" /><circle cx={73} cy={32} r={9.5} fill="#2e3446" /></>,
    tete: <>
      <ellipse cx={50} cy={55} rx={31} ry={27} fill="#fff" />
      <g stroke="none" fill="#2e3446"><ellipse cx={38.5} cy={53} rx={7.4} ry={9.4} transform="rotate(-28 38.5 53)" /><ellipse cx={61.5} cy={53} rx={7.4} ry={9.4} transform="rotate(28 61.5 53)" /></g>
      <g stroke="none">{[-1, 1].map(s => <g key={s}><circle cx={50 + s * 11} cy={52} r={3.3} fill="#fff" /><circle cx={50 + s * 11} cy={52.3} r={2} fill={T} /></g>)}</g>
      <Nez y={60} /><Bouche y={64} /><Joues y={64} ecart={19} />
    </>,
  },
  renard: {
    corps: '#ec7a2c', ventre: '#fff8ee', reperes: { haut: 30, large: 42, yeux: 50 },
    derriere: <>
      <Pointe s={-1} base={34} pointe={[28, 8]} fond="#ec7a2c" dedans="#fff1e0" /><Pointe s={1} base={34} pointe={[28, 8]} fond="#ec7a2c" dedans="#fff1e0" />
      <g stroke="none" fill={T}><path d="M22 8 L19.6 19 L26 15 Z M78 8 L80.4 19 L74 15 Z" /></g>
    </>,
    tete: <>
      <path d="M20 50 C20 34 34 27 50 27 C66 27 80 34 80 50 C80 60 70 70 58 76 Q50 80 42 76 C30 70 20 60 20 50 Z" fill="#ec7a2c" />
      <path d="M22.5 54 C31 57 41 61 50 71 C59 61 69 57 77.5 54 C75 64 64 73 52 78 Q50 79 48 78 C36 73 25 64 22.5 54 Z" fill="#fff8ee" stroke="none" />
      <Yeux y={50} /><ellipse cx={50} cy={70.5} rx={3.8} ry={2.8} fill={T} stroke="none" />
    </>,
  },
  hibou: {
    corps: '#8b6a4e', ventre: '#d9b48c', reperes: { ecart: 12, oeil: 7.5, cote: 30 },
    derriere: <g fill="#8b6a4e"><path d="M27 38 L21 15 L41 29 Z" /><path d="M73 38 L79 15 L59 29 Z" /></g>,
    tete: <>
      <ellipse cx={50} cy={54} rx={30} ry={28} fill="#8b6a4e" />
      <g stroke="none" fill="#d9b48c"><circle cx={38} cy={52} r={12.5} /><circle cx={62} cy={52} r={12.5} /></g>
      {[-1, 1].map(s => <g key={s}><circle cx={50 + s * 12} cy={52} r={7.6} fill="#fff" strokeWidth={1.8} /><circle cx={50 + s * 12} cy={52.5} r={4.4} fill={T} stroke="none" /><circle cx={50 + s * 12 + 1.5} cy={50.8} r={1.5} fill="#fff" stroke="none" /></g>)}
      <path d="M46 59 L54 59 L50 67 Z" fill="#f4a62a" strokeWidth={1.8} />
      <g fill="none" stroke="#6a4f39" strokeWidth={1.6}><path d="M44 31 q3 3 6 0 q3 3 6 0" /></g>
    </>,
  },
  lapin: {
    corps: '#f1ede8', reperes: { haut: 32, large: 42 },
    derriere: <>{[-1, 1].map(s => <g key={s} transform={`rotate(${s * 10} ${50 + s * 12} 20)`}>
      <ellipse cx={50 + s * 12} cy={18} rx={7.5} ry={19} fill="#f1ede8" /><ellipse cx={50 + s * 12} cy={19} rx={3.6} ry={13} fill="#f7b3c2" stroke="none" />
    </g>)}</>,
    tete: <>
      <ellipse cx={50} cy={56} rx={28} ry={26} fill="#f1ede8" />
      <g stroke="none" fill="#fff"><ellipse cx={45.5} cy={64} rx={6.5} ry={5} /><ellipse cx={54.5} cy={64} rx={6.5} ry={5} /></g>
      <Yeux y={53} ecart={10.5} /><Nez y={59.5} fill="#f28aa0" l={3.2} />
      <path d="M50 63.6 v2.4" strokeWidth={1.8} /><rect x={47.4} y={66} width={5.2} height={4.4} rx={1} fill="#fff" strokeWidth={1.5} />
      <Joues y={63} ecart={18} />
    </>,
  },
  ours: {
    corps: '#9c6b43', ventre: '#d8b48a',
    derriere: <><Oreille x={28} y={32} r={9.5} fond="#9c6b43" dedans="#d8b48a" /><Oreille x={72} y={32} r={9.5} fond="#9c6b43" dedans="#d8b48a" /></>,
    tete: <>
      <ellipse cx={50} cy={55} rx={30} ry={27} fill="#9c6b43" />
      <ellipse cx={50} cy={64} rx={12} ry={9} fill="#e3c39b" stroke="none" />
      <Yeux /><Nez y={58.5} l={4.6} /><Bouche y={63.2} /><Joues y={62} ecart={19} />
    </>,
  },
  tigre: {
    corps: '#f39a2b', ventre: '#fff',
    derriere: <><Oreille x={28} y={33} r={8.5} fond="#f39a2b" dedans="#fff" /><Oreille x={72} y={33} r={8.5} fond="#f39a2b" dedans="#fff" /></>,
    tete: <>
      <ellipse cx={50} cy={55} rx={31} ry={27} fill="#f39a2b" />
      <g stroke="none" fill="#fff"><ellipse cx={41} cy={66} rx={10} ry={7} /><ellipse cx={59} cy={66} rx={10} ry={7} /><ellipse cx={50} cy={72} rx={7} ry={4.5} /></g>
      <g strokeWidth={2.6} fill="none"><path d="M50 29 v8 M42 30.5 l2 6 M58 30.5 l-2 6 M19.5 50 h7 M20 57 h6 M80.5 50 h-7 M80 57 h-6" /></g>
      <Yeux /><Nez y={59.5} fill="#f28aa0" l={3.6} /><Bouche y={63.8} /><Moustaches y={65} />
    </>,
  },
  koala: {
    corps: '#a3a9b3', ventre: '#e9e3ea', reperes: { ecart: 13, cote: 29 },
    derriere: <><Oreille x={22} y={38} r={14} fond="#a3a9b3" dedans="#e9e3ea" /><Oreille x={78} y={38} r={14} fond="#a3a9b3" dedans="#e9e3ea" /></>,
    tete: <>
      <ellipse cx={50} cy={56} rx={28} ry={26} fill="#a3a9b3" />
      <Yeux ecart={13} /><ellipse cx={50} cy={61} rx={6.4} ry={8.4} fill="#3b3f4a" />
      <path d="M45.5 72 Q50 75 54.5 72" fill="none" strokeWidth={1.8} /><Joues y={64} ecart={18} />
    </>,
  },
  grenouille: {
    corps: '#7cc05a', ventre: '#d9efc0', reperes: { haut: 32, large: 32, yeux: 40, ecart: 15, oeil: 3.6, cote: 32, cou: 81 },
    tete: <>
      <Silhouette fill="#7cc05a"><ellipse cx={50} cy={60} rx={33} ry={22} /><circle cx={35} cy={40} r={11} /><circle cx={65} cy={40} r={11} /></Silhouette>
      {[-1, 1].map(s => <g key={s}><circle cx={50 + s * 15} cy={40} r={6.6} fill="#fff" strokeWidth={1.8} /><circle cx={50 + s * 15} cy={40.5} r={3.6} fill={T} stroke="none" /><circle cx={50 + s * 15 + 1.2} cy={39} r={1.3} fill="#fff" stroke="none" /></g>)}
      <g stroke="none" fill={T}><circle cx={46.5} cy={57} r={1.2} /><circle cx={53.5} cy={57} r={1.2} /></g>
      <path d="M33 65 Q50 77 67 65" fill="none" strokeWidth={2} /><Joues y={65} ecart={24} />
    </>,
  },
  licorne: {
    corps: '#f7f4fb', reperes: { haut: 30, large: 42, yeux: 52 },
    derriere: <><Pointe s={-1} base={34} pointe={[22, 12]} fond="#f7f4fb" dedans="#f9c6da" /><Pointe s={1} base={34} pointe={[22, 12]} fond="#f7f4fb" dedans="#f9c6da" /></>,
    tete: <>
      <ellipse cx={50} cy={55} rx={28} ry={27} fill="#f7f4fb" />
      <g strokeWidth={1.8}>
        <path d="M58 29 C70 30 80 40 79 56 C74 48 68 42 60 40 Z" fill="#a77bf3" />
        <path d="M54 28 C64 28 72 36 74 48 C68 41 62 38 55 37 Z" fill="#5bc0eb" />
        <path d="M44 30 C50 26 58 28 62 34 C56 33 50 35 46 39 Z" fill="#ff7eb6" />
      </g>
      <ellipse cx={50} cy={69} rx={15} ry={9.5} fill="#f9d5e5" stroke="none" />
      <g stroke="none" fill="#c46a93"><ellipse cx={45} cy={69} rx={1.8} ry={2.6} /><ellipse cx={55} cy={69} rx={1.8} ry={2.6} /></g>
      <Yeux /><g strokeWidth={1.6} fill="none"><path d="M34.5 48.5 l-2.4 -2 M65.5 48.5 l2.4 -2" /></g><Joues y={61} ecart={19} />
    </>,
    devant: <>
      <path d="M45 31 L50 5 L55 31 Q50 33 45 31 Z" fill="#ffd166" />
      <g fill="none" strokeWidth={1.4}><path d="M46.5 24 Q50 26 53.5 22.5 M47.6 17 Q50 18.6 52.4 15.6 M48.6 10.5 Q50 11.5 51.4 9.6" /></g>
    </>,
  },
  singe: {
    corps: '#8a5a3c', ventre: '#e9c39b', reperes: { haut: 27, cote: 31 },
    derriere: <><Oreille x={20} y={55} r={10} fond="#8a5a3c" dedans="#e9c39b" /><Oreille x={80} y={55} r={10} fond="#8a5a3c" dedans="#e9c39b" /></>,
    tete: <>
      <ellipse cx={50} cy={53} rx={29} ry={28} fill="#8a5a3c" />
      <path d="M50 42 C44 34 28 36 29 52 C30 60 34 63 36 66 C38 76 44 80 50 80 C56 80 62 76 64 66 C66 63 70 60 71 52 C72 36 56 34 50 42 Z" fill="#e9c39b" stroke="none" />
      <g fill="none" strokeWidth={2}><path d="M47 26 q1 -5 4 -6 M51 26 q2 -4 6 -4" /></g>
      <Yeux y={52} ecart={10} /><g stroke="none" fill={T}><circle cx={47.6} cy={62} r={1.3} /><circle cx={52.4} cy={62} r={1.3} /></g>
      <path d="M42 68 Q50 74 58 68" fill="none" strokeWidth={1.9} />
    </>,
  },
  vache: {
    corps: '#fff', reperes: { haut: 27, yeux: 50 },
    derriere: <>
      <path d="M31 31 Q22 26 24 15 Q30 24 37 28 Z M69 31 Q78 26 76 15 Q70 24 63 28 Z" fill="#f4e7c8" />
      {[-1, 1].map(s => <g key={s} transform={`rotate(${s * 20} ${50 + s * 32} 42)`}><ellipse cx={50 + s * 32} cy={42} rx={10} ry={5} fill="#fff" /><ellipse cx={50 + s * 33} cy={42} rx={6} ry={2.4} fill="#f9b8c8" stroke="none" /></g>)}
    </>,
    tete: <>
      <ellipse cx={50} cy={52} rx={27} ry={28} fill="#fff" />
      <g stroke="none" fill="#2e3446"><path d="M30 36 C33 28 44 28 46 34 C47 40 40 44 34 43 C30 42 29 39 30 36 Z" /><ellipse cx={66} cy={44} rx={5} ry={6.4} /></g>
      <ellipse cx={50} cy={69} rx={18} ry={11} fill="#f9b8c8" />
      <g stroke="none" fill="#c4587a"><ellipse cx={44} cy={68} rx={2.2} ry={3} /><ellipse cx={56} cy={68} rx={2.2} ry={3} /></g>
      <Yeux y={50} /><path d="M45 74.5 Q50 77 55 74.5" fill="none" strokeWidth={1.7} />
    </>,
  },
  cheval: {
    corps: '#a8693b', reperes: { haut: 25, large: 40, yeux: 48, ecart: 12, cote: 24 },
    derriere: <><Pointe s={-1} base={30} pointe={[17, 10]} fond="#a8693b" dedans="#d9a77a" /><Pointe s={1} base={30} pointe={[17, 10]} fond="#a8693b" dedans="#d9a77a" /></>,
    tete: <>
      <ellipse cx={50} cy={52} rx={24} ry={30} fill="#a8693b" />
      <path d="M47 38 L53 38 L52.4 60 L47.6 60 Z" fill="#fff" stroke="none" />
      <ellipse cx={50} cy={71} rx={16.5} ry={10} fill="#d9a77a" />
      <g stroke="none" fill="#6b3f22"><ellipse cx={44} cy={70} rx={2} ry={2.8} /><ellipse cx={56} cy={70} rx={2} ry={2.8} /></g>
      <path d="M45 76 Q50 78.5 55 76" fill="none" strokeWidth={1.7} />
      <path d="M36 28 Q45 20 55 23 Q62 24 64 31 Q56 30 53 37 Q48 31 41 35 Q41 29 36 28 Z" fill="#4a2f20" strokeWidth={1.8} />
      <Yeux y={48} ecart={12} />
    </>,
  },
  souris: {
    corps: '#b5bac6', ventre: '#eceef2', reperes: { haut: 33, large: 40, yeux: 54, ecart: 10 },
    derriere: <><Oreille x={24} y={29} r={15} fond="#b5bac6" dedans="#f7b3c2" /><Oreille x={76} y={29} r={15} fond="#b5bac6" dedans="#f7b3c2" /></>,
    tete: <>
      <ellipse cx={50} cy={57} rx={27} ry={25} fill="#b5bac6" />
      <Yeux y={54} ecart={10} /><circle cx={50} cy={63} r={3.2} fill="#f28aa0" strokeWidth={1.6} />
      <path d="M50 66.2 v1.6 M46.2 68 Q48 70.2 50 67.8 Q52 70.2 53.8 68" fill="none" strokeWidth={1.6} /><Moustaches y={64} /><Joues y={64} ecart={17} />
    </>,
  },
  poussin: {
    corps: '#ffd23f', reperes: { haut: 26 },
    tete: <>
      <path d="M48 27 Q44 16 51 17 Q49 21 55 20 Q54 25 51 27 Z" fill="#ffd23f" strokeWidth={1.8} />
      <circle cx={50} cy={54} r={29} fill="#ffd23f" />
      <Yeux y={52} ecart={10} /><Joues y={61} ecart={17} />
      <path d="M44 59 L56 59 L50 66 Z" fill="#ff9f1c" strokeWidth={1.8} /><path d="M44.5 59.4 L55.5 59.4" strokeWidth={1.4} />
    </>,
  },
}

/* ---------- les accessoires ---------- */

const OR = '#ffc928', OR_FONCE = '#e0a100', ROUGE = '#e63946', ROUGE_FONCE = '#b81d2b', BLEU = '#3a6fd8', BLEU_CLAIR = '#6d97ea', NUIT = '#2b3042'

/** Un chapeau posé sur la tête : centré, à la largeur de la tête, un peu penché. */
function Chapeau({ r, quoi }: { r: Reperes; quoi: Accessoire }) {
  const w = r.large
  // Le bas du chapeau ne descend jamais jusqu'aux yeux.
  const pose = (d: number, h: number) => Math.min(r.haut + d, r.yeux - r.oeil - h - 3)
  switch (quoi) {
    case 'couronne': {
      const c = Math.min(w * 0.68, 31), h = 15
      return <g transform={`translate(50 ${pose(3, 2)}) rotate(-7)`}>
        <path d={`M${-c / 2} 0 L${-c / 2} ${-h * 0.78} L${-c / 4} ${-h * 0.36} L0 ${-h} L${c / 4} ${-h * 0.36} L${c / 2} ${-h * 0.78} L${c / 2} 0 Q0 3 ${-c / 2} 0 Z`} fill={OR} />
        <path d={`M${-c / 2} -4.5 Q0 -1.6 ${c / 2} -4.5 L${c / 2} 0 Q0 3 ${-c / 2} 0 Z`} fill={OR_FONCE} strokeWidth={1.6} />
        <g strokeWidth={1.4}><circle cx={0} cy={-h} r={2} fill={OR} /><circle cx={-c / 2} cy={-h * 0.78} r={1.8} fill={OR} /><circle cx={c / 2} cy={-h * 0.78} r={1.8} fill={OR} />
          <circle cx={0} cy={-7.4} r={2.4} fill={ROUGE} /><circle cx={-c / 3.3} cy={-7.6} r={1.7} fill={BLEU} /><circle cx={c / 3.3} cy={-7.6} r={1.7} fill={BLEU} /></g>
      </g>
    }
    case 'hautforme': {
      const b = w * 0.5, c = w * 0.3, h = 21
      return <g transform={`translate(50 ${pose(4, 3)}) rotate(-9)`}>
        <ellipse cx={0} cy={0} rx={b} ry={4.4} fill={NUIT} />
        <path d={`M${-c} 0 L${-c - 1.5} ${-h} Q0 ${-h - 3.5} ${c + 1.5} ${-h} L${c} 0 Q0 3.4 ${-c} 0 Z`} fill={NUIT} />
        <path d={`M${-c - 0.3} -5.5 Q0 -2.4 ${c + 0.3} -5.5 L${c} 0 Q0 3.4 ${-c} 0 Z`} fill={ROUGE} strokeWidth={1.6} />
        <path d={`M${-c + 3} ${-h + 4} L${-c + 2.6} -8`} stroke="#fff" strokeOpacity={0.25} strokeWidth={2.4} />
      </g>
    }
    case 'diplome': {
      return <g transform={`translate(50 ${pose(5, 4)}) rotate(-5)`}>
        <path d={`M${-w * 0.36} 4 C${-w * 0.36} -8 ${w * 0.36} -8 ${w * 0.36} 4 Q0 7 ${-w * 0.36} 4 Z`} fill={NUIT} />
        <path d={`M${-w * 0.62} -6 L0 -14 L${w * 0.62} -6 L0 2 Z`} fill="#3a4158" />
        <circle cx={0} cy={-6} r={1.8} fill={OR} strokeWidth={1.2} />
        <path d={`M0 -6 L${w * 0.44} -4 L${w * 0.44} 9`} fill="none" stroke={OR_FONCE} strokeWidth={1.8} />
        <path d={`M${w * 0.44 - 2.2} 8 L${w * 0.44 + 2.2} 8 L${w * 0.44 + 2.8} 15 L${w * 0.44 - 2.8} 15 Z`} fill={OR} strokeWidth={1.4} />
      </g>
    }
    case 'casquette': {
      const h = w * 0.42
      return <g transform={`translate(50 ${pose(6, 9)}) rotate(-4)`}>
        <path d={`M${-w / 2} 2 C${-w / 2} ${-h * 1.1} ${w / 2} ${-h * 1.1} ${w / 2} 2 Q0 5 ${-w / 2} 2 Z`} fill={ROUGE} />
        <path d={`M0 ${-h * 0.8} Q${-w * 0.12} ${-h * 0.4} ${-w * 0.15} 3 M0 ${-h * 0.8} Q${w * 0.12} ${-h * 0.4} ${w * 0.15} 3`} fill="none" stroke={ROUGE_FONCE} strokeWidth={1.6} />
        <circle cx={0} cy={-h * 0.82} r={2.2} fill={ROUGE_FONCE} strokeWidth={1.4} />
        <path d={`M${-w * 0.5} 2 Q0 ${h * 0.62} ${w * 0.5} 2 Q0 ${h * 0.24} ${-w * 0.5} 2 Z`} fill={ROUGE_FONCE} />
        <path d={`M-4 ${-h * 0.42} l1.6 -3.4 l1.6 3.4 l3.6 0.3 l-2.8 2.4 l0.9 3.5 l-3.3 -1.9 l-3.3 1.9 l0.9 -3.5 l-2.8 -2.4 Z`} transform={`translate(${-w * 0.2} 0)`} fill={OR} stroke="none" />
      </g>
    }
    case 'bonnet': {
      const b = w + 4, h = b * 0.5
      return <g transform={`translate(50 ${pose(9, 8)}) rotate(-5)`}>
        <path d={`M${-b / 2 + 1} 0 C${-b / 2} ${-h * 1.1} ${b / 2} ${-h * 1.1} ${b / 2 - 1} 0 Z`} fill={BLEU} />
        <path d={`M-6 ${-h * 0.75} q6 4 12 0 M-10 ${-h * 0.45} q10 5 20 0`} fill="none" stroke={BLEU_CLAIR} strokeWidth={1.6} />
        <rect x={-b / 2 - 1.5} y={-3} width={b + 3} height={9} rx={4.5} fill={BLEU_CLAIR} />
        <g stroke={BLEU} strokeWidth={1.4}>{[...Array(Math.floor(b / 5))].map((_, i) => <path key={i} d={`M${-b / 2 + 3 + i * 5} -0.6 v4.8`} />)}</g>
        <circle cx={0} cy={-h * 0.86} r={5.6} fill={OR} />
      </g>
    }
    case 'casque': {
      const s = r.cote + 1.5, y = r.yeux + 1
      const arc = `M${50 - s} ${y} C${50 - s} ${r.haut - 16} ${50 + s} ${r.haut - 16} ${50 + s} ${y}`
      return <g>
        <path d={arc} fill="none" strokeWidth={7.6} /><path d={arc} fill="none" stroke={ROUGE} strokeWidth={3.6} />
        {[-1, 1].map(k => <g key={k}>
          <rect x={50 + k * s - 5.5} y={y - 9} width={11} height={18} rx={5.5} fill={ROUGE} />
          <rect x={50 + k * s - (k < 0 ? -2.2 : 5)} y={y - 6} width={2.8} height={12} rx={1.4} fill={NUIT} stroke="none" />
        </g>)}
      </g>
    }
    default: return null
  }
}

function Lunettes({ r, quoi }: { r: Reperes; quoi: Accessoire }) {
  const y = r.yeux, e = r.ecart
  if (quoi === 'lunettes') {
    const l = Math.min(Math.max(r.oeil * 2.9, 11), e * 2 - 4), h = l * 0.74
    return <g>
      <path d={`M${50 - e - l / 2} ${y - 1} L${50 - r.cote} ${y - 3} M${50 + e + l / 2} ${y - 1} L${50 + r.cote} ${y - 3}`} strokeWidth={2} />
      <path d={`M${50 - e + l / 2} ${y - h * 0.25} Q50 ${y - h * 0.6} ${50 + e - l / 2} ${y - h * 0.25}`} fill="none" strokeWidth={2.2} />
      {[-1, 1].map(k => <g key={k}>
        <path d={`M${50 + k * e - l / 2} ${y - h / 2} H${50 + k * e + l / 2} Q${50 + k * e + l / 2} ${y + h / 2} ${50 + k * e} ${y + h / 2} Q${50 + k * e - l / 2} ${y + h / 2} ${50 + k * e - l / 2} ${y - h / 2} Z`} fill={T} strokeWidth={1.8} />
        <path d={`M${50 + k * e - l * 0.22} ${y - h * 0.3} l${l * 0.18} ${h * 0.4}`} stroke="#fff" strokeOpacity={0.55} strokeWidth={1.6} />
      </g>)}
    </g>
  }
  if (quoi === 'rondes') {
    const c = Math.min(Math.max(r.oeil * 1.85, 6.4), e - 2.2)
    return <g fill="none">
      <path d={`M${50 - e - c} ${y} L${50 - r.cote} ${y - 2} M${50 + e + c} ${y} L${50 + r.cote} ${y - 2}`} strokeWidth={1.8} stroke="#8a4b22" />
      <path d={`M${50 - e + c} ${y - 1} Q50 ${y - 4} ${50 + e - c} ${y - 1}`} strokeWidth={2} stroke="#8a4b22" />
      {[-1, 1].map(k => <circle key={k} cx={50 + k * e} cy={y} r={c} fill="#d6ecff" fillOpacity={0.35} stroke="#8a4b22" strokeWidth={2.4} />)}
    </g>
  }
  return null
}

function Cou({ r, quoi }: { r: Reperes; quoi: Accessoire }) {
  const y = r.cou
  if (quoi === 'noeud') return <g transform={`translate(50 ${y + 4})`}>
    <path d="M-2 0 L-12 -6.5 Q-14.5 0 -12 6.5 Z M2 0 L12 -6.5 Q14.5 0 12 6.5 Z" fill={ROUGE} />
    <g fill="#fff" stroke="none" opacity={0.8}><circle cx={-8} cy={-1.6} r={1.2} /><circle cx={-9.5} cy={2.8} r={1} /><circle cx={8} cy={-1.6} r={1.2} /><circle cx={9.5} cy={2.8} r={1} /></g>
    <rect x={-3.2} y={-4} width={6.4} height={8} rx={2.2} fill={ROUGE_FONCE} />
  </g>
  if (quoi === 'echarpe') return <g>
    <path d={`M${50 + 9} ${y + 4} L${50 + 18} ${y + 3} L${50 + 21} ${y + 20} L${50 + 12} ${y + 21} Z`} fill="#2a9d5c" />
    <path d={`M${50 + 12.4} ${y + 21} l-0.6 3 M${50 + 15.4} ${y + 20.6} l-0.3 3 M${50 + 18.4} ${y + 20.2} l0 3`} strokeWidth={1.4} />
    <path d={`M${50 - 27} ${y - 4} Q50 ${y + 7} ${50 + 27} ${y - 4} L${50 + 28} ${y + 4} Q50 ${y + 16} ${50 - 28} ${y + 4} Z`} fill="#2a9d5c" />
    <path d={`M${50 - 27.5} ${y} Q50 ${y + 11.5} ${50 + 27.5} ${y}`} fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={2.2} />
  </g>
  if (quoi === 'medaille') return <g>
    <path d={`M${50 - 15} ${y - 2} L${50 - 1} ${y + 11} L${50 + 3} ${y + 8} L${50 - 9} ${y - 2} Z`} fill={BLEU} strokeWidth={1.6} />
    <path d={`M${50 + 15} ${y - 2} L${50 + 1} ${y + 11} L${50 - 3} ${y + 8} L${50 + 9} ${y - 2} Z`} fill={ROUGE} strokeWidth={1.6} />
    <circle cx={50} cy={y + 12.5} r={6.6} fill={OR} />
    <path d={`M50 ${y + 8.6} l1.2 2.5 l2.7 0.3 l-2 1.9 l0.6 2.7 l-2.5 -1.4 l-2.5 1.4 l0.6 -2.7 l-2 -1.9 l2.7 -0.3 Z`} fill={OR_FONCE} stroke="none" />
  </g>
  return null
}

/** Le dessin complet : oreilles, épaules, ce qui se porte au cou, la tête, les lunettes, le chapeau. */
export function DessinAvatar({ a, taille, cadre = '-3 -6 106 106' }: { a: Avatar; taille: number; cadre?: string }) {
  const d = DESSINS[a.animal]
  const r = { ...BASE, ...d.reperes }
  return (
    <svg viewBox={cadre} width={taille} height={taille} aria-hidden overflow={cadre === '-3 -6 106 106' ? 'visible' : 'hidden'}>
      <g stroke={T} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
        {d.derriere}
        <path d="M13 101 C15 88 30 80 50 80 C70 80 85 88 87 101 Z" fill={d.corps} />
        {d.ventre && <path d="M36 101 C37 92 43 86 50 86 C57 86 63 92 64 101 Z" fill={d.ventre} stroke="none" />}
        {a.cou && <Cou r={r} quoi={a.cou} />}
        {d.tete}
        {a.yeux && <Lunettes r={r} quoi={a.yeux} />}
        {a.tete && <Chapeau r={r} quoi={a.tete} />}
        {d.devant}
      </g>
    </svg>
  )
}
