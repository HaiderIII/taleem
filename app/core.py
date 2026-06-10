"""Noyau : modele Exercise, registre de generateurs, helpers de calcul/format.

Tout generateur est une fonction sans argument qui renvoie un Exercise.
On l'enregistre avec @generator(...). Le registre est ensuite interroge
par le moteur adaptatif pour produire des fiches personnalisees.
"""
from __future__ import annotations

import random
from dataclasses import dataclass, field
from math import gcd


# --------------------------------------------------------------------------
# Modele
# --------------------------------------------------------------------------
@dataclass
class Exercise:
    topic: str            # identifiant court, ex: "frac_add"
    topic_label: str      # libelle lisible
    levels: list          # niveaux concernes, ex: ["3e", "2nde"]
    subject: str          # "math" | "physique"
    question: str         # enonce a donner a l'eleve
    answer: str           # reponse courte
    steps: list = field(default_factory=list)   # etapes de correction
    difficulty: int = 1


# registre : topic_id -> {fn, label, levels, subject, difficulty}
REGISTRY: dict[str, dict] = {}


def generator(topic, label, levels, subject, difficulty=1):
    """Decorateur d'enregistrement d'un generateur d'exercice."""
    def deco(fn):
        REGISTRY[topic] = {
            "fn": fn,
            "label": label,
            "levels": levels,
            "subject": subject,
            "difficulty": difficulty,
        }
        return fn
    return deco


def eligible_topics(level, subjects):
    """Topics disponibles pour un niveau et une liste de matieres."""
    return {
        tid: meta
        for tid, meta in REGISTRY.items()
        if level in meta["levels"] and meta["subject"] in subjects
    }


# --------------------------------------------------------------------------
# Themes : regroupement des topics par chapitre (ordre facon livret de liaison)
# --------------------------------------------------------------------------
LEVEL_ORDER = {"3e": 0, "2nde": 1, "1ere": 2, "term": 3}

THEMES = {
    "math": [
        ("Calcul numérique",
         ["priorites", "frac_add", "frac_mult", "puissances", "racine_simpl",
          "radicaux_somme", "conjugue", "puiss_quotient", "pourcentage"]),
        ("Calcul littéral",
         ["distributivite", "identite_carre", "dev_double", "identite_axb",
          "diff_carres", "dev_mixte", "facto_commun", "facto_diff2", "reduire_frac"]),
        ("Équations",
         ["equation1", "eq_produit", "second_degre", "forme_canonique",
          "eq_exp_ln", "eq_rationnelle", "traduction_equation"]),
        ("Étude de signes & inéquations",
         ["inequation_produit", "inequation_second"]),
        ("Fonction exponentielle",
         ["exp_simplif", "exp_factor"]),
        ("Dérivation",
         ["derivee_poly", "derivee_composee", "derivee_produit", "derivee_quotient"]),
        ("Primitives & intégrales",
         ["primitive_poly", "integrale_poly"]),
        ("Limites",
         ["limite_poly"]),
        ("Suites",
         ["suite_arith", "suite_geo", "somme_arith", "somme_geo"]),
        ("Fonctions affines",
         ["fonction_image", "fonction_antecedent", "coef_directeur", "evolution"]),
        ("Géométrie repérée & produit scalaire",
         ["distance_pts", "produit_scalaire", "equation_droite"]),
        ("Théorème de Pythagore",
         ["pythagore"]),
    ],
    "physique": [
        ("Conversions & unités", ["conversion", "conv_vitesse"]),
        ("Vitesse & ondes", ["vitesse", "ondes", "periode"]),
        ("Électricité", ["ohm", "puissance_elec"]),
        ("Quantité de matière (mole)",
         ["mole_masse", "mole_avogadro", "concentration", "concentration_masse"]),
        ("Masse volumique", ["masse_vol"]),
        ("Énergie", ["energie_cin"]),
        ("Proportionnalité", ["produit_croix"]),
    ],
}


def themes_for(subject):
    """Liste ordonnee (theme, [topic_ids existants]) + un theme 'Autres' pour
    tout topic non classe, afin de ne jamais perdre un exercice."""
    groups = []
    classified = set()
    for theme, ids in THEMES.get(subject, []):
        present = [t for t in ids if t in REGISTRY]
        classified.update(present)
        if present:
            groups.append((theme, present))
    leftovers = [t for t, m in REGISTRY.items()
                 if m["subject"] == subject and t not in classified]
    if leftovers:
        groups.append(("Autres", leftovers))
    return groups


# --------------------------------------------------------------------------
# Helpers nombres "calcul mental compatible"
# --------------------------------------------------------------------------
def ri(a, b):
    return random.randint(a, b)


def nz(a, b):
    """Entier non nul dans [a, b]."""
    x = 0
    while x == 0:
        x = random.randint(a, b)
    return x


def sign():
    return random.choice([-1, 1])


def pick(seq):
    return random.choice(seq)


def simplify(n, d):
    if d < 0:
        n, d = -n, -d
    g = gcd(abs(n), abs(d)) or 1
    return n // g, d // g


def fr(x):
    """Formate un nombre a la francaise (virgule decimale)."""
    s = f"{x:g}"
    return s.replace(".", ",")


def ffmt(n, d):
    """Formate une fraction simplifiee."""
    n, d = simplify(n, d)
    if d == 1:
        return str(n)
    return f"{n}/{d}"


# --------------------------------------------------------------------------
# Helpers de formatage d'expressions
# --------------------------------------------------------------------------
_SUP = str.maketrans("0123456789-", "⁰¹²³⁴⁵⁶⁷⁸⁹⁻")


def sup(n):
    """Exposant en Unicode : sup(2) -> ^2 visuel."""
    return str(n).translate(_SUP)


def pm(n):
    """' + 3' ou ' - 3' pour chainer des termes."""
    return f"+ {n}" if n >= 0 else f"- {abs(n)}"


def join_terms(terms):
    """Assemble un polynome a partir de (coef, suffixe).

    suffixe ex: 'x' + sup(2), 'x', ''. Coefs nuls ignores, 1x -> x.
    """
    out = ""
    first = True
    for coef, suf in terms:
        if coef == 0:
            continue
        a = abs(coef)
        if suf == "":
            coefstr = str(a)
        else:
            coefstr = "" if a == 1 else str(a)
        if first:
            prefix = "-" if coef < 0 else ""
            out = f"{prefix}{coefstr}{suf}"
            first = False
        else:
            op = " - " if coef < 0 else " + "
            out += f"{op}{coefstr}{suf}"
    return out or "0"


# raccourcis exposants courants
X2 = "x" + sup(2)
X3 = "x" + sup(3)
