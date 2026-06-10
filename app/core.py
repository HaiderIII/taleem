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
