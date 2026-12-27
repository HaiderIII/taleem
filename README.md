# Taleem

Le site de l'aide aux devoirs du dimanche (تعلیم, « éducation ») : l'appel, le comportement
de chaque élève avec une note pour le bénévole suivant, les photos de leurs copies, des
fiches PDF préparées par Claude à leur niveau, à imprimer, et des jeux de fin de séance.

## Pour les bénévoles

On se connecte avec son prénom et le code de l'association. Sur téléphone, les quatre
onglets de la séance sont en bas, les autres dans « Plus ».

Pendant la séance :

- **Aujourd'hui** : ce qu'il y a à faire, les notes à lire en arrivant, et les prochains
  dimanches. S'il n'y a pas de soutien un dimanche (vacances, fête), on le note ici et le
  reste du site en tient compte.
- **Présences** : l'appel, et l'historique du mois. Si le réseau coupe, les pointages
  partent tout seuls à son retour. Le lendemain, les élèves pas pointés sont notés absents,
  dans les créneaux où l'appel a commencé.
- **Fiches** : les fiches prêtes à imprimer (l'énoncé pour l'élève, le corrigé pour soi),
  et le formulaire pour en demander une : exercices, mini-jeu, quiz, évaluation, bac ou
  brevet blanc, mélange, découverte (des mini-exercices à partir d'une vidéo YouTube,
  à choisir épisode par épisode dans une bibliothèque), cours et
  méthodes.
- **Comportement** : vert, orange ou rouge pour chaque élève, et une note pour le
  prochain bénévole (ce qu'il a fait, où il bloque, ce qui a marché).

Dans « Plus » :

- **Élèves** : le dossier de chacun, ses notions, ses copies et ses fiches. On peut aussi y
  photographier une leçon : Claude prépare un contrôle, puis corrige les réponses et fait un mémo.
- **Travaux** : les photos de ce que les élèves ont fait. Claude les lit pour suivre leur
  niveau. Une fiche faite se photographie aussi : son QR code retrouve l'élève.
- **Jeux** : le quiz en direct (les élèves jouent sur un téléphone, sans compte), Le bon
  sens (des cartes de vocabulaire à découper, en anglais, espagnol et allemand, avec la
  prononciation) et les mini-jeux à imprimer.
- **Points** : l'effort et le progrès de chacun, vus par les bénévoles seulement.
- **Ressources** : les sites officiels de l'Éducation nationale et des outils libres.
- **Remarques** : signaler un bug ou proposer une idée. Claude répond, Faiz décide.
- **Stats** : combien de fiches, en combien de temps.

Claude travaille depuis le Mac de Faiz. Quand il est allumé, une fiche demandée arrive en
quelques minutes ; sinon elle attend son retour. Le reste du site marche sans lui.

Le guide en images et en vidéos est dans [`docs/guide`](docs/guide/README.md).

## Les données des élèves

Ce sont des mineurs : prénom et initiale seulement, rien de médical ni de familial. Un
dossier peut être effacé en entier. Aucune donnée d'élève ne va dans ce dépôt.

## Pour le développement

React, Vite et Tailwind pour le site ; un Worker Cloudflare (Hono) et une base D1 pour
l'API ; un veilleur sur le Mac qui lance Claude pour les fiches et les copies.

Il faut Node 24.

```bash
npm ci
npm run db:local      # une fois, puis à chaque nouvelle migration
npm run dev           # http://localhost:5173
npm run verify        # types, tests et build
```

Avant de lancer, créer `.dev.vars` (hors git) avec `TALEEM_CODE` (le code de connexion
local), `TALEEM_SECRET` et `TALEEM_AGENT_TOKEN`.

| Dossier | Contenu |
|---|---|
| `src/` | le site |
| `worker/` | l'API |
| `shared/` | les règles communes au site, à l'API et au Mac |
| `migrations/` | la base D1 |
| `outils/` | le veilleur et les commandes de Claude |
| `latex/` | la mise en page des fiches |
| `ressources/` | le catalogue des documents d'où viennent les exercices |

Fusionner sur `main` met le site en ligne : Cloudflare lance `npm run verify`, puis
déploie si tout passe. S'il y a une migration, lancer `npm run db:prod` avant de fusionner.

Le détail est dans [`CLAUDE.md`](CLAUDE.md), et l'apparence dans [`docs/charte.md`](docs/charte.md).
