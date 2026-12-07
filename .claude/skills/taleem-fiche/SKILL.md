---
name: taleem-fiche
description: Fabriquer une fiche Taleem (exercices, mini-jeu, quiz, évaluation, fiche mélange, contrôle de leçon ou mémo) en LaTeX pour un élève de l'aide aux devoirs, la compiler en PDF et la déposer sur le site. À utiliser pour traiter une demande de la file, remplir la réserve d'un élève, ou quand Faiz demande une fiche.
---

# Fabriquer une fiche Taleem

Une fiche est imprimée et faite sur papier (l'association limite les écrans). Elle doit
être juste, à la hauteur de l'élève, et donner envie. Tout se passe dans le dépôt Taleem.

## 1. Comprendre l'élève

```bash
node outils/taleem.mjs contexte <eleve_id> > travail/<id>/contexte.json
```

Lire en entier : `eleve.classe`, `eleve.profil` (ton propre suivi), `eleve.infos` (ce que
les bénévoles ont noté : goûts, besoins), `notions` (acquis / en cours / difficile),
`comportements` (les notes de passation récentes disent ce qui s'est passé à la séance),
`travaux` et `copies[].analyse` (ce qu'il a fait en classe, en devoirs, en contrôle, avec
sa note : c'est le meilleur indice de ce que sa classe voit en ce moment et de son niveau
réel), et `fiches` (ne pas refaire la même chose : varier les exercices et les contextes).

**Coller au cours.** Une fiche sert d'abord ce qu'il travaille en classe en ce moment :
le chapitre des travaux récents (origine `cours`, `devoirs`, `controle`), au niveau que
montrent ses copies. Un contrôle raté ou une erreur qui revient passe avant tout le reste.

Si une demande est traitée, ses champs priment : `type`, `matiere`, `notion`,
`consignes` (ce que le bénévole a vu, le temps qu'il reste, ce qui intéresse l'élève).
Sans notion donnée, choisir d'après le suivi : une notion `difficile` ou `en_cours` de
la matière demandée, sinon la notion du programme de sa classe la plus utile en ce moment.

## 1 bis. Une fiche qui part d'une leçon (types `controle` et `memo`)

Le bénévole a photographié la leçon que l'élève devait apprendre. Récupérer tout le fil :

```bash
node outils/taleem.mjs lecon <lecon_id> travail/<demande_id>
```

Cela télécharge les photos de la leçon (`lecon_1.jpg`…), le LaTeX des contrôles et mémos
déjà faits sur cette leçon, et les photos des réponses de l'élève (`reponses_….jpg`).
Lire toutes les photos de la leçon (outil Read) avant d'écrire quoi que ce soit.

**La leçon est la seule source.** On contrôle ce qui est écrit dans la leçon, avec ses
mots, ses définitions, ses exemples et ses notations, rien de plus. Si une photo est
illisible ou coupée, le dire dans le résumé et ne poser que des questions sur ce qui se
lit. Si la leçon est entièrement illisible : `echec` avec une phrase simple (« La photo
est floue : reprends-la de plus près, à plat »).

**Contrôle de leçon** (`controle`) : une interrogation de 10 à 15 minutes, une page, sur
10 points, comme en classe :
- d'abord la restitution (définitions, règle, formule, dates, vocabulaire : « Que dit la
  leçon sur… ? », un texte à trous, relier, vrai/faux) ;
- puis 1 ou 2 applications directes, comme les exemples de la leçon ;
- barème indiqué à chaque question. Assez de place pour répondre.
- Un 2e contrôle sur la même leçon reprend surtout ce qui a été raté au 1er (voir les
  analyses de ses réponses), avec d'autres formulations, et vérifie le reste en bref.
Corrigé : les réponses attendues avec le barème, ce que chaque question vérifie, et
comment noter une réponse à moitié juste.

**Mémo** (`memo`) : une page à garder dans le cahier pour réviser.
- S'il y a des réponses pas encore corrigées (`deja_corrigee: false`) : d'abord les
  corriger. Lire le LaTeX du contrôle et la photo des réponses, puis écrire l'analyse
  pour le bénévole : la note sur 10, ce qu'il sait, ce qu'il n'a pas su, le type
  d'erreur, une phrase sur quoi reprendre ; l'enregistrer avec
  `node outils/taleem.mjs analyse <copie_id> <fichier.txt> --fiche <fiche_id>` (sur chaque
  copie de réponses), et mettre à jour ses notions (`notions`, voir `taleem-copies`).
- Puis le mémo, centré sur ce qu'il n'a pas su (sinon sur toute la leçon) : l'essentiel
  en quelques encadrés, une méthode en étapes numérotées, un exemple résolu, le piège à
  éviter, et des **moyens mnémotechniques** (phrase, image, rime, acronyme ; seulement
  des astuces justes et courantes, aucune invention fausse). En bas, « Vérifie-toi » : 3
  questions courtes, les réponses dans le corrigé.
- Ton simple et encourageant, du niveau de sa classe, une page.

## 2. Rester dans le programme de sa classe

- Le niveau vient de `classe`, ajusté par le profil. Un élève en difficulté travaille
  la notion de sa classe par des marches plus basses, pas un programme d'une autre classe
  sans le dire.
- Repères : `ressources/sources.md`, les PDF de `ressources/pdf/` (catalogue
  `ressources/pdf/index.md`), et les « Repères annuels de progression » d'Éduscol pour
  le CP à la 3e. Vocabulaire et notations de l'école française (virgule décimale,
  « numérateur », « COD », etc.).
- Aucune donnée inventée présentée comme vraie : un problème peut être fictif, mais pas
  une date historique, une loi physique ou une règle de grammaire approximative.

## 3. Écrire le LaTeX

Dossier de travail : `travail/<demande_id ou reserve-eleve-date>/` (ignoré par git).
Partir de la classe `latex/taleem.cls` et des exemples `latex/exemples/` :

```latex
\documentclass[college]{../../latex/taleem}   % primaire | college | lycee, + corrige
\begin{document}
\fiche{Prénom}{Classe}{Titre}{Matière}
...
\bilan
\end{document}
```

Commandes : `\rappel{…}`, `exo` avec titre et étoiles (1 à 3), `\lignes{n}`,
`\seyes{n}` (primaire), `\carreaux{5cm}`, `\cadre{3cm}`, `\case[1cm]`, `jeu`,
`\bilan`. Le reste en LaTeX ordinaire et TikZ.

Pour s'inspirer d'exercices de professeurs (niveau, formulations, progressions), voir
`ressources/sources.md` : y piocher des idées, ne pas recopier de fiche entière.

Règles de toutes les fiches :
- Une à deux pages pour l'énoncé. 20 à 30 minutes de travail (10 à 20 pour un jeu).
- La première question est réussie à coup sûr (confiance), puis ★ → ★★★.
- Assez de place pour écrire sur la feuille. Au primaire : `primaire`, peu de texte,
  consignes d'une phrase, `\seyes`.
- Tutoiement, phrases courtes, pas d'emoji, pas de tiret long, pas de surtitre.
  Les contextes des problèmes reprennent ses goûts quand on les connaît.
- Seulement le prénom de l'élève. Imprimable en noir et blanc.

Selon le type :
- **exercices** : 3 à 5 exercices, un rappel court si utile (la fiche n'est pas un cours).
- **jeu** : un jeu papier sur la notion travaillée, voir `latex/jeux.md`. Il doit avoir
  une solution, et une seule quand c'est le principe du jeu : la vérifier en la
  calculant toi-même avant de publier (chemin du labyrinthe, mot du code secret, grille).
- **quiz** : 8 à 12 questions rapides (vrai/faux, QCM, réponse courte).
- **evaluation** : 4 à 6 items qui couvrent la notion, du plus simple au plus complet.
- **melange** (matière `plusieurs`) : pour l'élève qui a fini ses devoirs et s'ennuie.
  Une fiche variée et plaisante de son niveau, 20 minutes : 6 à 8 petites activités de
  matières différentes, par exemple un calcul mental ou une énigme de logique, une
  question de français (conjugaison, vocabulaire, orthographe), une question d'histoire
  ou de géographie de son programme (une carte à compléter, une frise, « qui suis-je ? »),
  une question de sciences, quelques mots d'anglais s'il en fait, un mini-jeu pour finir.
  Toujours dans les programmes de sa classe ou des classes d'avant (rien qu'il n'a pas
  encore vu), avec des faits exacts. Ton de défi (« Défi 1 », des points ou des étoiles à
  gagner). Reprendre en douceur une notion fragile au milieu des autres. Corrigé complet.

- **controle**, **memo** : voir « 1 bis » plus haut.

**Le corrigé**, document à part avec l'option `corrige`, est pour le bénévole :
les réponses avec les étapes, les erreurs probables à surveiller, et pour chaque
exercice un « coup de pouce » à donner sans donner la réponse. Pour une évaluation, ce
que chaque item dit de la notion (acquis / en cours / difficile).

## 4. Compiler et relire

```bash
cd travail/<id> && tectonic -X compile enonce.tex && tectonic -X compile corrige.tex
```

Puis lire les deux PDF (outil Read sur le PDF) : rien ne déborde, pas de page presque
vide, les cases et les lignes sont à leur place, les réponses du corrigé sont justes.
Corriger et recompiler tant que ce n'est pas propre.

## 5. Publier

La barre de progression du site suit ce que tu fais (lire le dossier, la leçon, écrire
le .tex, compiler, relire le PDF, publier) : garder cet ordre, sans détour.

```bash
node outils/taleem.mjs publier --eleve <eleve_id> --type <type> --matiere <matiere> \
  --notion "<notion>" --titre "<titre court>" \
  --resume "<pour le bénévole : ce que ça travaille, durée>" \
  --enonce travail/<id>/enonce.pdf --corrige travail/<id>/corrige.pdf \
  --tex travail/<id>/enonce.tex [--demande <demande_id>]
```

`--demande` passe la demande à « Prête ». Si la notion n'est pas encore dans sa carte,
l'y ajouter en `en_cours` (`notions`, voir `taleem-copies`).

En cas d'impossibilité (élève introuvable, demande incompréhensible) :
`node outils/taleem.mjs echec <demande_id> "<raison claire pour le bénévole>"`.
