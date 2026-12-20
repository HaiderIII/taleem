/**
 * La fin d'une question, à l'heure de cet appareil, à partir du reste_ms donné par le serveur.
 * Le serveur mesure le reste avant le trajet réseau : on prend le milieu de l'aller-retour, et
 * l'heure de fin ne fait que reculer d'un relevé à l'autre (jamais de seconde qui remonte ou
 * qui bloque quand une réponse arrive en retard). Une nouvelle question repart de zéro.
 */
export function suivreFin() {
  let cle = '', fin = 0
  return {
    noter(etape: string, reste_ms: number, envoye: number, recu: number) {
      const f = (envoye + recu) / 2 + reste_ms
      if (etape !== cle) { cle = etape; fin = f } else fin = Math.min(fin, f)
    },
    reste: (maintenant: number) => Math.max(0, fin - maintenant) / 1000,
  }
}
