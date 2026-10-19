# Taleem (تعلیم) : suivi de soutien scolaire

Le carnet de suivi de mes élèves, géré avec Claude. Je lui demande des
exercices, je lui envoie les copies, et il corrige, adapte le niveau et range
tout ici. Il n'y a rien à installer : ce sont des fichiers Markdown,
synchronisés par git entre le PC et le téléphone.

## Où trouver quoi

- `eleves/index.md` : la liste des élèves.
- `eleves/<élève>/profil.md` : niveau, objectifs, points forts et points
  faibles.
- `eleves/<élève>/<matière>/suivi.md` : la carte des notions (⚪🔴🟡🟢),
  les erreurs récurrentes et le journal des séances.
- `eleves/<élève>/<matière>/seances/<date>_<chapitre>/fiche.md` : la notion,
  le rappel de cours, les exercices, le corrigé et mon retour.
  Les photos sont dans le sous-dossier `copies/`.
- `ressources/pdf/` : mes PDF (DS, livrets, cours). Je les dépose en vrac
  à la racine de ce dossier et Claude les range par matière et niveau, puis
  les ajoute au catalogue `index.md`.
- `ressources/sources.md` : les sites de référence (ChingMath, Henri-IV,
  Louis-le-Grand, Labolycée…).

Le fonctionnement que Claude suit est décrit dans `CLAUDE.md`.

## Exemples de demandes

- « Lina, maths : 5 exos sur le second degré, elle est à l'aise avec le
  discriminant. »
- « Voilà ce qu'a fait Mehdi en physique » + photos.
- « Où en est Lina en maths ? »

Si j'oublie de dire l'élève ou la matière, Claude me le demande.

## PC et téléphone

- **PC** : Claude Code dans ce dossier. Pour les photos, je les glisse
  dans `depot/`, ou je les colle dans le chat.
- **Téléphone** : Claude Code sur claude.ai/code (ou dans l'appli Claude),
  sur le dépôt GitHub `HaiderIII/taleem`. Pour lire les fiches, j'ouvre
  l'appli GitHub : le Markdown et les formules s'y affichent. Pour archiver
  une photo, je l'envoie dans `depot/` avec l'appli GitHub, ou je la colle
  dans le chat (Claude retranscrit alors le contenu dans la fiche).

Claude fait `git pull` au début et un commit + push à la fin de chaque
action, donc les deux appareils restent à jour.

## Ancienne version

L'ancien générateur Python (site WSGI, fiches HTML aléatoires) est dans
l'historique git, au commit `ddf45ce`.
