# Mini-jeux papier

Pour les élèves qui ont fini leurs devoirs : un jeu qui révise leur année (voir le skill,
« Le mini-jeu de fin de séance » : toujours plusieurs matières mélangées) ou une notion
demandée, 10 à 20 minutes, sans écran, imprimable en noir et blanc. Chaque jeu se
vérifie avant publication : la solution existe, et elle est unique quand c'est le principe.
Le corrigé donne la solution.

| Jeu | Pour quoi | Comment le faire |
|---|---|---|
| Labyrinthe de calcul | tables, opérations, fractions, conversions | grille TikZ ; on avance de case voisine en case voisine si la réponse vérifie une règle (multiple de 7, égal à 1/2…). Un seul chemin du départ à la sortie. Exemple : `exemples/jeu-cm1.tex`. |
| Code secret | tout calcul, conjugaison, vocabulaire | chaque réponse donne une lettre, les lettres forment un mot lié à l'élève ou à la notion. |
| Coloriage magique | calcul, natures de mots | zones numérotées, chaque réponse donne une couleur ; ou « colorie les cases où… ». Dessin simple en TikZ. |
| Mots croisés | vocabulaire, définitions, anglais, sciences | grille TikZ, définitions numérotées en dessous. Vérifier chaque croisement. |
| Mots mêlés | orthographe, vocabulaire anglais | grille de lettres TikZ, liste des mots à trouver ; le mot restant avec les lettres non barrées fait une phrase. |
| Dominos à découper | fractions = décimaux = pourcentages, mot = définition | cartes en TikZ avec pointillés de découpe, une chaîne unique qui se referme. |
| Bataille navale | repérage, coordonnées, fractions sur une droite | deux grilles par joueur, se joue à deux élèves. |
| Course aux étoiles | révision de plusieurs notions | 10 défis de difficulté croissante, chaque défi réussi rapporte des étoiles à colorier. |
| Enquête | lecture, logique, calcul | une petite histoire et des indices à calculer ou à lire pour trouver le coupable. |
| Vrai ou faux express | règles, définitions | 15 affirmations, on coche, on compte ses points. |
| Sudoku des calculs | calcul, tables, conversions | grille 4×4 ou 6×6 ; certaines cases sont des calculs à faire d'abord, leur résultat est le chiffre de la case. Solution unique, vérifiée. |
| Nombres croisés | calcul, problèmes | comme des mots croisés, avec des nombres : chaque définition est un calcul ou un petit problème. Vérifier chaque croisement. |
| Carré magique | additions, relatifs, fractions | compléter un carré 3×3 dont lignes, colonnes et diagonales ont la même somme. |
| Pyramide de calcul | opérations, calcul littéral | chaque brique est la somme (ou le produit) des deux du dessous ; certaines briques sont données. |
| Escape game papier | plusieurs matières | 4 à 6 énigmes, chacune donne un chiffre du cadenas final ; l'histoire relie les énigmes. |
| Chasse au trésor | repérage, coordonnées, cartes | un quadrillage ou une carte ; chaque bonne réponse donne la case suivante ; le trésor est sur la dernière. |
| Jeu de l'oie de révision | plusieurs matières | plateau de 20 à 30 cases à imprimer, cartes questions numérotées, un dé ; se joue à deux. |
| Loto, bingo | calcul mental, vocabulaire | une grille par élève, des cartes à tirer ; on coche le résultat. |
| Memory à découper | mot et définition, calcul et résultat, date et événement | 12 à 16 cartes en paires, pointillés de découpe. |
| L'intrus | vocabulaire, classement, sciences | des séries de 4 à 5 éléments, trouver l'intrus et dire pourquoi. |
| Anagrammes et mots en désordre | orthographe, vocabulaire, langues | remettre les lettres dans l'ordre ; un indice par mot. |
| Message codé | conjugaison, calcul, anglais | un alphabet chiffré (César, symboles) : décoder une phrase, puis en coder une. |
| Qui suis-je ? | histoire, sciences, géographie, grammaire | 3 indices par devinette, du plus difficile au plus facile ; moins d'indices, plus de points. |
| Le bon chemin | toutes les notions | un parcours de cases numérotées ; **la réponse donne la case suivante**, sans que la forme la trahisse : pour un calcul, le résultat est le numéro de la case (« va à la case qui porte ton résultat ») ; pour un QCM, chaque réponse, bonne ou mauvaise, envoie vers une case, jamais « Impasse » écrit à côté. Les mauvaises réponses mènent à des cases pièges qui ressemblent aux autres : « Oups : retourne à la case d'où tu viens », ou une case piège par mauvaise réponse qui renvoie à la bonne case. Jamais un renvoi fixe vers une case qui ne serait pas celle d'où l'élève arrive. Mélanger les numéros pour qu'on ne devine pas l'ordre. |

**Un jeu se voit.** Il est dessiné (skill, « 1 octies ») : une `\scene` au début, le plateau, la grille ou la carte en grand
(au moins la moitié de la largeur, cases de 1,2 cm ou plus), un petit dessin par épreuve, indice ou défi, et la récompense à la fin
(`coffre`, `coupe`, `medaille`). Départ et arrivée se marquent avec un dessin (`perso`, `robot`, `bateau`, `coffre`), pas avec un mot.
Peu de texte : une question par épreuve, une ligne chacune. Au moins un tiers des épreuves se font sur un dessin : dans L'intrus, des
vitrines de dessins (`oiseau`, `poisson`, `papillon`, `velo`, `tortue`), dans Memory, des images, dans Qui suis-je, un objet à reconnaître.

**La forme d'un jeu ne doit jamais donner la réponse** : pas de mot comme « Impasse » ou « Faux » à côté d'un choix, pas de chemin qui se devine au dessin, pas de case piège reconnaissable, pas de lettres du code secret qu'on peut deviner sans calculer. Vérifier avant de publier : un élève qui répondrait au hasard ou qui suivrait la forme ne doit pas pouvoir finir.

Varier d'une fois à l'autre : le veilleur impose la forme d'un mini-jeu sans notion (« Forme imposée »), tirée parmi celles que l'élève n'a pas eues récemment. Noter dans `sources.json` le `format` « jeu: <nom du jeu> » (le nom exact de cette liste) : c'est ce qui permet la rotation.
