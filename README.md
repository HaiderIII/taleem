# Taleem

Le site de suivi de l'aide aux devoirs : l'appel, le comportement de chaque élève avec
une note pour le bénévole suivant, les photos de leurs copies, et des fiches PDF
préparées par Claude à leur niveau, à imprimer.

## Pour les bénévoles

On se connecte avec son prénom et le code de l'association.

- **Aujourd'hui** : les notes laissées à la dernière séance, à lire en arrivant.
- **Présences** : l'appel, et l'historique du mois.
- **Comportement** : vert, orange ou rouge pour chaque élève, et une note pour le
  prochain bénévole (ce qu'il a fait, où il bloque, ce qui a marché).
- **Élèves** : le dossier de chacun. Dans **Copies**, on photographie son travail :
  Claude le lit et ajuste son niveau.
- **Fiches** : les fiches prêtes à imprimer (l'énoncé pour l'élève, le corrigé pour
  soi), et le formulaire pour en demander une (exercices, mini-jeu, quiz, évaluation).
- **Ressources** : les sites officiels de l'Éducation nationale et des outils libres.

Une fiche demandée arrive en 1 à 3 minutes quand le Mac de Faiz est allumé ; sinon elle
attend, et il y a toujours des fiches d'avance pour chaque élève.

## Pour Faiz

Voir `CLAUDE.md` (fonctionnement, commandes) et `docs/charte.md` (apparence).

Mise en route :

```bash
npm install --legacy-peer-deps
npm run db:local && npm run dev      # en local, code « local »
npm run deploy                       # en ligne
./outils/installer-veilleur.sh       # le veilleur sur le Mac
```
