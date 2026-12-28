# Charte de Taleem

Les règles viennent du site de l'association Fineec (`~/Projects/association/site`,
`SUIVI.md` et `tmp/brief.md`). Seules les couleurs changent, pour coller à l'école.

## Couleurs : le manuscrit

Depuis le 28/12/2026 (« la trousse », bleue, avant) : le papier, l'encre, l'or et la céramique.

| Rôle | Couleur (jour) | Jeton | Sert à |
|---|---|---|---|
| Papier | ivoire `#FDFBF5` | `bg` | le fond |
| Encre | pétrole `#18282D` | `ink` | le texte |
| Bleu canard | `#0F5C66` | `accent` | agir : boutons, liens, onglet choisi |
| Vert olive | `#3E681E` | `success` | acquis, fait, présent |
| Or | `#EBBC48` | `now` | aujourd'hui, la note à lire en arrivant |
| Rouge brique | `#B03028` | `attention` | absent, erreur, notion difficile |
| Aubergine | `#78427E` | `jeu` | les jeux |

Comportement : `vert` `#1F8754`, `orange` `#D67400`, `rouge` `#CC2D2D`. La couleur n'est
jamais seule : toujours le rond et le mot.

Les couleurs vivent dans `src/index.css` (variables) et `tailwind.config.js` (jetons).
Pas de code couleur en dur dans les pages.

## Règles reprises de Fineec

- Jour par défaut, nuit au choix du bénévole (`src/lib/theme.ts`, couleurs dans `src/index.css`, interrupteur éclipse d'Athar dans `src/components/eclipse/`) ; le quiz garde ses couleurs. Sur une couleur pleine, `text-sur-plein`, jamais `text-white`.
- Texte : rien sous 14 px, 16 px pour le texte courant. Champs à 16 px (pas de zoom iOS).
- Marges : 32 px sur téléphone, 80 px sur ordinateur, colonne de 80rem centrée
  (classe `colonne`).
- Paragraphes justifiés avec coupure à partir de 768 px (classes `texte`,
  `prose-taleem`), alignés à gauche sur téléphone.
- Rien n'est coupé : boutons et liens courts sur une ligne (`whitespace-nowrap`),
  titres ni justifiés ni coupés.
- Geist servie par le site (`public/fonts/`, licence OFL). Aucun contenu externe chargé,
  aucun outil de suivi.
- Mouvement : durées 160, 280, 560 ms, courbe `cubic-bezier(.2,.7,.2,1)`, apparition au
  défilement (`.apparait`), respect de « réduire les animations ».
- Écriture : pas de surtitre, pas de formules creuses, pas de gras en série, pas de
  tiret long, pas d'introduction qui explique la page. Aucun texte inventé présenté
  comme vrai.
- Ressources : une seule page, recherche instantanée, filtres avec leur nombre,
  nombre de résultats, adresse qui garde la sélection (`?type=…&niveau=…&q=…`).
  Une ressource s'ouvre directement, avec son format.

## Composants

`src/components/ui.tsx` : `Page` → `PageHeader` → `Tabs` → `Block`. Listes plutôt que
tableaux sur téléphone (sauf la grille des présences, qui défile). Boutons de 44 px de
haut au moins, pour le pouce.
