---
name: taleem-copies
description: Lire les photos de copies d'un élève de Taleem, en tirer son niveau réel, et mettre à jour son suivi (analyse de chaque copie, carte des notions, profil). À utiliser quand des copies attendent d'être lues ou que Faiz envoie des photos.
---

# Lire les copies d'un élève

Les bénévoles photographient ce que l'élève a fait (ses devoirs, une fiche Taleem). Ce
que tu en tires règle le niveau des prochaines fiches et aide le bénévole suivant.

## 1. Récupérer

```bash
mkdir -p travail/copies-<eleve_id>
node outils/taleem.mjs contexte <eleve_id> > travail/copies-<eleve_id>/contexte.json
node outils/taleem.mjs copies <eleve_id> travail/copies-<eleve_id>
```

La seconde commande liste les photos pas encore lues, avec leur fichier. Lire chaque
image (outil Read). Si une copie correspond à une fiche Taleem (`fiche_id`), lire aussi
son énoncé (`GET /api/fiches/<id>/tex` via le contexte, ou le titre) pour comparer.

## 2. Analyser chaque copie

Pour chaque photo, un texte court (fichier `analyse-<id>.txt`) :
- ce qui a été fait, et ce qui est juste ou faux ;
- le type d'erreur (calcul, méthode, consigne mal lue, notion pas comprise, inattention) ;
- ce qui montre de l'autonomie ou au contraire beaucoup d'aide ;
- une phrase pour le bénévole : quoi reprendre avec lui.
Si la photo est illisible ou hors sujet, le dire simplement.

```bash
node outils/taleem.mjs analyse <copie_id> travail/copies-<eleve_id>/analyse-<id>.txt [--fiche <fiche_id>]
```

Si c'était une fiche Taleem : `node outils/taleem.mjs fiche-statut <fiche_id> faite`.

## 3. Mettre à jour la carte des notions

Fichier JSON, un tableau ; seulement les notions vues sur ces copies :

```json
[{ "matiere": "maths", "notion": "Fractions égales", "etat": "en_cours",
   "commentaire": "Réussit en multipliant, bloque pour simplifier (7 déc.)" }]
```

États : `non_vu`, `difficile`, `en_cours`, `acquis`. Noms de notions stables et
courts, ceux du programme, pour qu'une même notion ne se retrouve pas sous deux noms
(regarder celles qui existent déjà dans le contexte). `acquis` seulement sur plusieurs
réussites sans aide.

```bash
node outils/taleem.mjs notions <eleve_id> travail/copies-<eleve_id>/notions.json
```

## 4. Réécrire le profil

Le profil est le « point de Claude » que les bénévoles lisent sur la fiche de l'élève.
Le réécrire en entier (pas d'ajout en bas), en Markdown simple, 10 à 25 lignes :

- **Niveau observé** : par matière, par rapport aux attendus de sa classe.
- **Points forts**
- **À travailler en priorité** : 2 ou 3 notions, dans l'ordre.
- **Erreurs qui reviennent**
- **Ce qui marche avec lui** (d'après les notes de passation et les infos).
- **Prochaines fiches** : ce que tu prépareras ensuite.

Faits observés seulement, ton bienveillant et concret, rien de médical ni de familial,
pas de jugement sur l'enfant. Daté (« au 7 décembre »).

```bash
node outils/taleem.mjs profil <eleve_id> travail/copies-<eleve_id>/profil.md
```
