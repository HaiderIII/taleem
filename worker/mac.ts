/**
 * Ce que le jeton du Mac peut appeler : les routes /agent, et quelques lectures et gestes
 * dont outils/taleem.mjs a besoin. Rien d'autre (liste des élèves, effacements…).
 */
const ROUTES_DU_MAC: [string, RegExp][] = [
  ['*', /^\/api\/agent(\/|$)/],
  ['GET', /^\/api\/(copies|enonces|lecon-photos)\/[^/]+\/image$/],
  ['GET', /^\/api\/lecons\/[^/]+$/],
  ['GET', /^\/api\/fiches\/[^/]+\/tex$/],
  ['GET', /^\/api\/stats$/],
  ['POST', /^\/api\/demandes$/],
  ['PATCH', /^\/api\/fiches\/[^/]+$/],
]
export const routeDuMac = (methode: string, chemin: string) =>
  ROUTES_DU_MAC.some(([m, r]) => (m === '*' || m === methode) && r.test(chemin))
