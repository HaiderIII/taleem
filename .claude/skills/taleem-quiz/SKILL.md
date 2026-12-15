---
name: taleem-quiz
description: Écrire des questions pour le quiz en direct de Taleem (onglet Quiz) pour les élèves d'un créneau, dans toutes leurs matières et à leur niveau, d'après la bibliothèque, puis les déposer dans la banque. À utiliser quand le veilleur le demande ou que Faiz veut des questions de quiz.
---

# Questions du quiz en direct

Les élèves répondent sur leur téléphone, en 20 secondes, pendant que le bénévole projette
la question. Une question doit se lire et se comprendre vite, avoir **une seule bonne
réponse**, et être **exacte** : une erreur dans un quiz s'apprend comme une vérité.

## 1. Pour qui

`contexte-quiz.json` (préparé par le veilleur) : `eleves` (classe, filière, niveau,
matières) du créneau, et `deja` (les questions déjà dans la banque : ne pas les refaire,
ni des variantes trop proches).

Répartir **environ 30 questions** entre les classes présentes, au prorata du nombre
d'élèves (au moins 3 par classe présente). Pour chaque classe, mélanger leurs matières
(maths, français, histoire-géo, sciences, anglais s'ils en font…), sans plus de la moitié
dans une même matière.

## 2. D'où viennent les questions

De la bibliothèque, comme les fiches (`node outils/ressources.mjs chercher "<notion>" --classe <c>`,
`… page <id> <n>`) : les notions du programme de la classe, normalement vues à cette date
de l'année (ou les années d'avant). `source` : « <id bibliothèque> p. <n> ».

## 3. La forme

- QCM à 4 réponses (ou vrai/faux à 2 réponses, `["Vrai", "Faux"]`), une seule juste.
- Énoncé de 120 caractères au plus, réponses de 40 au plus. Pas de calcul qui demande un
  brouillon : du calcul mental, une règle, un mot, une date, une définition, une image mentale.
- Les mauvaises réponses sont plausibles (erreurs fréquentes), jamais absurdes ni piégeuses.
- La bonne réponse change de place (`bonne` : 0 à 3, réparti).
- `explication` : une phrase qui dit pourquoi, pour la correction à l'écran.
- Vocabulaire et notations de l'école française, du niveau de la classe. Pas de prénom
  d'élève, rien de personnel.

## 4. Déposer

`travail/quiz-<créneau>-<date>/questions.json` :

```json
[{ "classe": "4e", "matiere": "maths", "enonce": "Combien font 7 × 8 ?",
   "choix": ["54", "56", "64", "48"], "bonne": 1,
   "explication": "7 × 8 = 56 (5, 6, 7, 8 : 56 = 7 × 8).", "source": "eduscol-cycle4 p. 12" }]
```

Vérifier chaque réponse juste avant de déposer, puis :

```bash
node outils/taleem.mjs quiz travail/quiz-<créneau>-<date>/questions.json --creneau <créneau>
```

(`--creneau` : `g1`, `g2`, `g3` ou `tous`, celui de la consigne ; il retire la demande.)
