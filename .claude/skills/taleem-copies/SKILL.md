---
name: taleem-copies
description: Lire les photos de copies d'un élève de Taleem (travaux de classe, devoirs, contrôles, fiches Taleem) avec leur énoncé, en tirer son niveau réel et ce que sa classe voit en ce moment, et mettre à jour son suivi (analyse de chaque copie, carte des notions, profil). À utiliser quand des copies attendent d'être lues ou que Faiz envoie des photos.
---

# Lire les copies d'un élève

Les bénévoles déposent des **travaux** : l'énoncé (photos, une fois pour tous) et la copie
de chaque élève qui l'a fait, avec son origine (`cours` fait en classe, `devoirs`,
`controle`, `fiche` Taleem), parfois une note et un commentaire du bénévole. Ce que tu en
tires règle le niveau des prochaines fiches, les aligne sur le cours, et aide le bénévole
suivant.

## 1. Récupérer

```bash
mkdir -p travail/copies-<eleve_id>
node outils/taleem.mjs contexte <eleve_id> > travail/copies-<eleve_id>/contexte.json
node outils/taleem.mjs copies <eleve_id> travail/copies-<eleve_id>
```

La seconde commande télécharge les copies pas encore lues et, pour chacune, l'énoncé de
son travail (`travail.enonces`, des fichiers images). Lire l'énoncé puis la copie (outil
Read) : on ne juge une réponse qu'avec la question sous les yeux. Pour une fiche Taleem
(`fiche_id`), l'énoncé est le LaTeX de la fiche : voir `fiches` dans le contexte. Une
copie sans énoncé se lit seule, avec prudence.

## 2. Analyser chaque copie

Pour chaque photo, un texte court (fichier `analyse-<id>.txt`) :
- le sujet (chapitre, notion) et d'où vient le travail ;
- ce qui a été fait, et ce qui est juste ou faux (avec la note de l'école si elle est donnée) ;
- le type d'erreur (calcul, méthode, consigne mal lue, notion pas comprise, inattention) ;
- ce qui montre de l'autonomie ou au contraire beaucoup d'aide ;
- une phrase pour le bénévole : quoi reprendre avec l'élève.
Si la photo est illisible ou hors sujet, le dire simplement.

Écriture d'enfant, crayon pâle, ratures : lire avec l'énoncé sous les yeux, il dit ce qui
est attendu. Un passage dont la lecture n'est pas sûre est signalé tel quel (« je lis 3/12,
peut-être 9/12 ») et ne compte jamais comme une erreur : ni dans l'analyse, ni dans les
notions, ni dans le profil. Mieux vaut « illisible, à vérifier avec l'élève » qu'une faute
inventée. Si plus d'un tiers de la copie est incertain, le dire en tête de l'analyse et
demander une photo plus nette (plus près, à plat, à la lumière).

**La qualité du travail rendu** (points de récompense, vus seulement par les bénévoles) :
un fichier `qualite-<id>.json` par copie, jugé **par rapport à son niveau** (sa classe, son
`niveau`, ses copies d'avant), jamais par rapport au meilleur de la classe :

```json
{ "complet": true, "soigne": true, "reussite": "en_progres", "corrige": false, "note10": 6 }
```

- `complet` : il a fait tout ce qui était demandé (ou tout ce qu'il pouvait faire dans le temps).
- `soigne` : écriture lisible, travail présenté, étapes écrites.
- `reussite` : `bien` (réussi pour son niveau), `en_progres` (mieux que ses copies
  d'avant, ou à moitié juste), `difficile` (sinon). Dans le doute, la valeur la plus favorable.
- `corrige` : il a corrigé ses erreurs (une deuxième version, des corrections au stylo).
- `note10` : seulement pour les réponses à un **contrôle de leçon**, la note sur 10 du
  barème. Rien pour les autres copies.
- Une copie illisible ou incertaine : pas de fichier qualité (on ne juge pas ce qu'on ne lit pas).
- Plusieurs photos d'un même travail : la qualité sur la dernière page suffit.

```bash
node outils/taleem.mjs analyse <copie_id> travail/copies-<eleve_id>/analyse-<id>.txt [--fiche <fiche_id>] \
  [--qualite travail/copies-<eleve_id>/qualite-<id>.json]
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

- **En classe en ce moment** : les chapitres vus dans les travaux récents, par matière.
- **Niveau observé** : par matière, par rapport aux attendus de sa classe (notes de
  contrôle comprises).
- **Points forts**
- **À travailler en priorité** : 2 ou 3 notions, dans l'ordre.
- **Erreurs qui reviennent**
- **Ce qui marche avec l'élève** (d'après les notes de passation et les infos).
- **Prochaines fiches** : ce que tu prépareras ensuite.

Faits observés seulement, ton bienveillant et concret, rien de médical ni de familial,
pas de jugement sur l'enfant. Daté (« au 7 décembre »).

```bash
node outils/taleem.mjs profil <eleve_id> travail/copies-<eleve_id>/profil.md
```
