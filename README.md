# Taleem (تعلیم) — générateur d'exercices Math / Physique

*Taleem* = « éducation / enseignement » en urdu.

Outil **prof** : génère des fiches d'**énoncés** (à imprimer/donner aux élèves)
avec leur **corrigé**, personnalisées par élève. Objectif : entraîner les
**réflexes de calcul** sur des exercices de base, avec des nombres aléatoires
mais « calcul mental compatible » (résultats propres, fractions réductibles,
triplets de Pythagore, discriminants carrés parfaits…).

Niveaux : **3e, Seconde, Première, Terminale** — matières : **Math, Physique**.

## Principe (boucle adaptative)

1. Tu crées un élève (niveau + matières).
2. Tu génères une fiche → 2 fichiers HTML : `..._enonce.html` et `..._corrige.html`.
3. L'élève fait les exercices, tu corriges.
4. Tu saisis les numéros ratés → le modèle de l'élève se met à jour.
5. La fiche suivante **insiste automatiquement** sur ses points faibles
   (et fait tourner les chapitres jamais travaillés).

Aucune dépendance externe : Python 3 standard (serveur WSGI via `wsgiref`,
stockage **SQLite**). Les fiches HTML s'impriment avec Ctrl+P (mise en page propre).

Trois façons de l'utiliser : **site web local**, **ligne de commande**, ou
**en ligne** (déployé sur un hébergeur Python, synchronisé entre appareils).

## Site web local (recommandé)

```bash
cd taleem
python taleem.py serve          # -> http://localhost:8770
```

Tout se fait à l'écran : créer un élève, générer une fiche (bouton « nouveaux
chiffres » pour la même fiche avec d'autres nombres), cocher les exercices ratés,
imprimer l'énoncé/corrigé, voir la progression. Un port libre est choisi
automatiquement. Options : `--port 9000`, `--no-open`.

Modes :
- **Onglets 📐 Maths / ⚛️ Physique / ✏️ Français** : tous les exercices classés
  par thème (façon livret de liaison), avec le niveau, 6 calculs par thème et un
  bouton « 🔄 Nouveaux nombres ». Un filtre permet de n'afficher qu'un niveau
  (3e→Term pour maths/physique, primaire/collège pour le français).
- **Accueil** : élèves + fiches personnalisées + suivi adaptatif.

Les maths sont rendues en **belle écriture (LaTeX via MathJax)** : `\dfrac`,
racines, exposants. Le français couvre homophones, conjugaison, pluriels,
accords et nature des mots.

## Mettre en ligne (PythonAnywhere — synchro PC + portable)

L'appli est une application **WSGI** (`app.webapp.application`), donc hébergeable
sur tout serveur Python. Les données (élèves, progression) vivent dans une base
**SQLite** unique → accessibles à l'identique depuis tous tes appareils.

Sur **PythonAnywhere** (offre gratuite, disque persistant) :

1. Crée un compte sur pythonanywhere.com, ouvre une **console Bash**.
2. Récupère le projet dans `/home/TON_USER/taleem` (git clone, ou upload du dossier).
3. Onglet **Web → Add a new web app → Manual configuration → Python 3.x**.
4. Édite le **fichier WSGI** (lien dans l'onglet Web), remplace tout par :
   ```python
   import os, sys
   path = "/home/TON_USER/taleem"
   if path not in sys.path:
       sys.path.insert(0, path)
   os.environ["TALEEM_PASSWORD"] = "choisis-un-mot-de-passe"   # protège l'accès
   from app.webapp import application      # noqa
   ```
5. Clique **Reload**. Ton site est en ligne sur `https://TON_USER.pythonanywhere.com`.

Notes :
- **Mot de passe** : si `TALEEM_PASSWORD` est défini, l'accès demande un identifiant
  (utilisateur `prof` par défaut, modifiable via `TALEEM_USER`). Recommandé en ligne.
- **Base de données** : `app/data/taleem.db` (persistant). Pour la placer ailleurs,
  définis `TALEEM_DB=/chemin/vers/taleem.db`.
- Aucune donnée identifiante : seul le **prénom** de l'élève est stocké.

## Ligne de commande

```bash
cd taleem

# 1. créer un élève
python taleem.py student-add --name "Lina" --level 2nde --subjects math,physique

# 2. voir les chapitres disponibles d'un niveau
python taleem.py topics --level 2nde

# 3. générer une fiche (20 exos par défaut)
python taleem.py generate --name "Lina" --n 20
#   -> ouvre les .html indiqués, imprime l'énoncé pour l'élève

# 3b. restreindre à une matière
python taleem.py generate --name "Lina" --n 15 --subject math

# 4. après correction : saisir les exercices ratés
python taleem.py record --name "Lina" --worksheet 20260610-203232-345 --wrong 2,5,7
#   (--wrong vide = tout juste)

# 5. suivre la progression
python taleem.py stats --name "Lina"

# lister les élèves
python taleem.py student-list
```

Les fiches sont écrites dans `app/data/output/`, les profils dans
`app/data/students/`, l'historique des fiches dans `app/data/worksheets/`.

## Chapitres couverts

| Niveau | Math | Physique |
|--------|------|----------|
| **3e** | priorités, fractions (+, ×), puissances, distributivité, (x+a)², équation 1er degré, Pythagore, pourcentages | conversions, v=d/t, loi d'Ohm, P=U·I |
| **2nde** | + (x+a)(x+b), (ax+b)², a²−b², racines, équation produit, image/antécédent d'une fonction affine, coefficient directeur, coefficient multiplicateur | + ρ=m/V, concentration |
| **1ère** | + dérivée d'un polynôme, second degré (Δ), forme canonique, suites arithmétiques/géométriques | + énergie cinétique, ondes (v=λf), période |
| **Term** | + dérivées composées (exp/ln/uⁿ), équations exp/ln, primitives, intégrales, limites de polynômes | (idem 1ère) |

## Ajouter un type d'exercice

Dans `app/gen_math.py` ou `app/gen_physique.py` :

```python
@generator("mon_id", "Libellé lisible", ["2nde", "1ere"], "math")
def mon_exo():
    a = nz(2, 9)          # entier non nul "propre"
    return Exercise("mon_id", "Libellé lisible", ["2nde", "1ere"], "math",
                    question=f"Calcule ...{a}...",
                    answer="...",
                    steps=["étape 1", "étape 2"])
```

Helpers dispo dans `app/core.py` : `ri/nz/pick/sign` (random propre),
`ffmt` (fractions), `fr` (virgule française), `join_terms`/`sup`/`pm`
(polynômes). Le chapitre devient aussitôt éligible au tirage adaptatif.

## Structure

```
taleem.py             point d'entrée CLI
wsgi.py               point d'entrée WSGI (hébergement)
app/core.py           modèle Exercise, registre, helpers
app/gen_math.py       générateurs maths (par niveau)
app/gen_physique.py   générateurs physique
app/students.py       profils + moteur adaptatif + stockage SQLite
app/worksheet.py      rendu HTML énoncé + corrigé
app/webapp.py         application WSGI + serveur local (sans dépendance)
app/cli.py            commandes
app/data/taleem.db    base SQLite (élèves, progression, fiches)
app/data/output/      fiches HTML imprimables (généré)
```
