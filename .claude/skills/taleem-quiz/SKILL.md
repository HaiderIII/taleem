---
name: taleem-quiz
description: Écrire des questions pour le quiz en direct de Taleem (onglet Jeux) pour les élèves d'un créneau, au niveau moyen de leurs classes, en cours, culture générale, sport et culture de l'islam, puis les déposer dans la banque. À utiliser quand le veilleur le demande ou que Faiz veut des questions de quiz.
---

# Questions du quiz en direct

Les élèves répondent sur leur téléphone, en 20 secondes, pendant que la question est
projetée. Une question doit se lire et se comprendre vite, avoir **une seule bonne
réponse**, et être **exacte** : une erreur dans un quiz s'apprend comme une vérité.

## 1. Pour qui, à quel niveau

`contexte-quiz.json` (préparé par le veilleur) : `eleves` (classe, filière, niveau,
matières) du créneau, et `deja` (les questions déjà dans la banque : ne pas les refaire,
ni des variantes trop proches).

Une partie mélange tous les élèves présents : on vise **leur niveau moyen**. Calculer la
classe moyenne du créneau (par exemple 6e, 4e et 2de → 4e) et écrire surtout pour elle,
avec quelques questions une classe au-dessous et au-dessus (`classe` de chaque question :
la classe visée).

## 2. Combien, de quels thèmes

Une partie (15, 20 ou 30 questions) a au plus 4 questions de culture de l'islam ; le reste
se partage entre le cours et la culture générale ou le sport, mélangés. Écrire donc par passage **20 de cours, 20 de culture générale ou de sport et 8 de culture
de l'islam** :

- **Culture de l'islam** (`theme: "islam"`) : voir la partie 4.
- **Cours** (`theme: "cours"`, `matiere` : maths, francais, histoire, svt, physique,
  anglais…, et **`notion`** : le chapitre, nom court du programme, « Fractions », « Passé
  composé », « La Révolution française » ; la même notion sous plusieurs formes est
  bienvenue : la date dans une question, le personnage dans une autre) : le programme de la classe visée, vu normalement à cette date ou les années
  d'avant, d'après la bibliothèque (`node outils/ressources.mjs chercher …`, `source` :
  « <id> p. <n> »). **Seulement ce qui se répond de tête en 20 secondes** : une
  définition, une règle, du vocabulaire, une conjugaison, une date, une carte, une unité,
  du calcul mental simple (« 7 × 8 », « la moitié de 3/4 »), « laquelle de ces phrases est
  correcte ». **Jamais** une équation à résoudre, un calcul en plusieurs étapes, une
  démonstration, un problème à lire : ça ne marche pas en quiz.
- **Culture générale et sport** (`theme: "culture"` ou `"sport"`, `matiere: "plusieurs"`) :
  **hors de l'école**, ce qui intéresse des jeunes de cet âge. Varier les sujets d'une
  question à l'autre et d'un passage à l'autre :
  - **drapeaux** (« À quel pays est ce drapeau ? », avec la photo du drapeau) et **capitales** ;
  - **histoire** : grandes civilisations (Égypte, Rome, Chine, empires musulmans, Mali),
    grandes découvertes, inventions qui ont changé le monde, monuments et leur époque ;
  - géographie du monde : pays, continents, océans, montagnes, fleuves, déserts, records ;
  - animaux et nature, espace et planètes, corps humain et santé, météo et climat ;
  - sciences du quotidien, technologie et inventeurs, langues du monde, cuisine du monde ;
  - logique et devinettes courtes ;
  - sport : règles, records, grandes compétitions, sports du monde, vocabulaire du sport. `source` : la référence du
  fait si on en a une, sinon vide.

## 3. Ce qu'il ne faut jamais mettre

Le public est musulman : **aucune question qui puisse choquer ou gêner**. Donc rien sur :
la sexualité, le corps dans un sens gênant, les relations amoureuses ; l'alcool, le porc,
les jeux d'argent, les drogues ; les fêtes ou rites d'autres religions présentés comme une
pratique (Noël, Halloween…) ; les horoscopes, la magie ; la musique, les chanteurs et les
clips ; la violence gratuite ; la mode et les célébrités. Rien de politique ni de polémique.
Pas de prénom d'élève, rien de personnel.

## 4. La culture de l'islam

Des faits **sûrs et largement admis**, posés avec respect :
- les cinq piliers, les noms des prières et leurs moments, le Ramadan, l'Aïd ;
- le Coran (nombre de sourates, première et dernière sourates, la Fatiha), la langue arabe ;
- les prophètes cités dans le Coran (Nouh, Ibrahim, Moussa, Issa, Mohammed ﷺ…) : leur nom
  et un fait connu, **jamais de représentation** ni de description physique ;
- le calendrier de l'hégire, ses mois, l'hégire elle-même ;
- La Mecque, Médine, Jérusalem (Al-Aqsa), la Kaaba, les grandes mosquées du monde ;
- l'histoire et les savants de la civilisation islamique (Al-Khwarizmi et l'algèbre,
  Ibn Sina, Al-Idrissi, la Maison de la sagesse, l'Andalousie…).

**Jamais** : une question de jurisprudence (avis qui divergent entre écoles), une question
sur un sujet qui divise les musulmans (groupes, courants, personnes controversées), une
question piège sur la religion, ni une « mauvaise réponse » qui serait irrespectueuse.
Dans le doute sur un fait, ne pas poser la question.

## 5. La forme

- QCM à 4 réponses (ou vrai/faux à 2 réponses, `["Vrai", "Faux"]`), une seule juste.
- Énoncé de 120 caractères au plus, réponses de 40 au plus : se lit et se comprend en
  5 secondes, se répond de tête (voir la partie 2).
- Les mauvaises réponses sont plausibles, jamais absurdes ni moqueuses.
- La bonne réponse change de place (`bonne` : 0 à 3, réparti).
- `explication` : une phrase qui dit pourquoi, pour la correction à l'écran.
- Vocabulaire et notations de l'école française, du niveau de la classe visée.

## 6. Une photo par question

Chaque question a une vraie photo en lien avec elle, affichée en grand au centre de l'écran :

```bash
node outils/taleem.mjs image "<ce qu'on doit voir, en anglais de préférence>" --n 8
```

Ces photos viennent de Wikimedia Commons, sous licence libre : on peut les montrer en
citant l'auteur. Choisir d'après le titre et la description celle qui montre **clairement**
le sujet (le lieu, l'objet, l'animal, le phénomène, le sport), puis mettre dans la question
`image_url` (l'adresse `url` donnée) et `image_credit` (« <auteur>, <licence>, Wikimedia Commons »).

- **Culture de l'islam : jamais de personne** sur la photo. Des lieux, de l'architecture,
  de la calligraphie, des objets, un ciel avec le croissant de lune.
- Pour les autres thèmes, de préférence sans visage ; jamais rien de ce que la partie 3
  écarte (tenues indécentes, alcool…), ni une photo choquante ou triste.
- La photo ne doit pas donner la réponse (pas de légende ni de texte qui la révèle).
- Une ou deux recherches par question au plus. Dans le doute sur ce que montre une photo,
  la télécharger dans le dossier de travail et la regarder, ou laisser la question sans
  photo (`image_url` absent) : l'écran affiche alors l'icône du thème.

## 7. Déposer

`travail/quiz-<créneau>-<date>/questions.json` :

```json
[{ "theme": "cours", "classe": "4e", "matiere": "maths", "enonce": "Combien font 7 × 8 ?",
   "choix": ["54", "56", "64", "48"], "bonne": 1, "explication": "7 × 8 = 56.", "source": "eduscol-cycle4 p. 12" },
 { "theme": "islam", "classe": "4e", "matiere": "plusieurs", "enonce": "Combien de sourates compte le Coran ?",
   "choix": ["99", "114", "120", "30"], "bonne": 1, "explication": "Le Coran compte 114 sourates.", "source": "",
   "image_url": "https://upload.wikimedia.org/…/800px-….jpg", "image_credit": "Nom de l'auteur, CC BY-SA 4.0, Wikimedia Commons" }]
```

Relire chaque question (exactitude, une seule bonne réponse, partie 3) avant de déposer :

```bash
node outils/taleem.mjs quiz travail/quiz-<créneau>-<date>/questions.json --creneau <créneau>
```

(`--creneau` : `g1`, `g2`, `g3` ou `tous`, celui de la consigne ; il retire la demande.)
