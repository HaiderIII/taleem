"""Generateurs d'exercices de francais (primaire / college).

Grammaire, orthographe, conjugaison : les reponses sont issues de listes
curees (pas de calcul), afin d'etre toujours correctes. Chaque generateur
pioche un item au hasard -> le bouton « nouveaux nombres » varie les exos.
"""
from __future__ import annotations

from .core import Exercise, generator, pick

PRIM_COL = ["primaire", "college"]


# --------------------------------------------------------------------------
# Homophones grammaticaux
# --------------------------------------------------------------------------
_HOMOPHONES = [
    ("Il ___ mangé une pomme.", "a / à", "a", "« a » = verbe avoir (il avait)."),
    ("Je vais ___ la plage.", "a / à", "à", "« à » = préposition (lieu)."),
    ("Mon frère ___ grand.", "et / est", "est", "« est » = verbe être (il était)."),
    ("Un café ___ un croissant.", "et / est", "et", "« et » = « et puis »."),
    ("Ils ___ très contents.", "son / sont", "sont", "« sont » = verbe être (ils étaient)."),
    ("___ vélo est neuf.", "Son / Sont", "Son", "« son » = le sien (déterminant)."),
    ("Range ___ affaires.", "ces / ses", "ses", "« ses » = les siennes (à lui)."),
    ("Regarde ___ étoiles.", "ces / ses", "ces", "« ces » = celles-là (montrer)."),
    ("___ sont mes amis.", "Ce / Se", "Ce", "« ce » devant être (ce sont)."),
    ("Il ___ lave les mains.", "ce / se", "se", "« se » = verbe pronominal."),
    ("Tu viens ___ tu restes ?", "ou / où", "ou", "« ou » = ou bien."),
    ("___ vas-tu ?", "Ou / Où", "Où", "« où » = le lieu."),
    ("Les oiseaux ___ un nid.", "on / ont", "ont", "« ont » = verbe avoir (ils avaient)."),
    ("___ part en vacances.", "On / Ont", "On", "« on » = il/quelqu'un."),
    ("Viens ___, tout de suite !", "la / là", "là", "« là » = ici (lieu)."),
    ("Prends ___ pomme.", "la / là", "la", "« la » = déterminant."),
]


@generator("homophones", "Homophones grammaticaux", PRIM_COL, "francais")
def homophones():
    phrase, options, rep, regle = pick(_HOMOPHONES)
    return Exercise("homophones", "Homophones grammaticaux", PRIM_COL, "francais",
                    f"Complète avec {options} : {phrase}", rep, [regle])


# --------------------------------------------------------------------------
# Conjugaison (tables curees)
# --------------------------------------------------------------------------
_PRON = ["je", "tu", "il/elle", "nous", "vous", "ils/elles"]
_CONJ = {
    "être": {
        "présent": ["suis", "es", "est", "sommes", "êtes", "sont"],
        "imparfait": ["étais", "étais", "était", "étions", "étiez", "étaient"],
        "futur": ["serai", "seras", "sera", "serons", "serez", "seront"],
    },
    "avoir": {
        "présent": ["ai", "as", "a", "avons", "avez", "ont"],
        "imparfait": ["avais", "avais", "avait", "avions", "aviez", "avaient"],
        "futur": ["aurai", "auras", "aura", "aurons", "aurez", "auront"],
    },
    "aller": {
        "présent": ["vais", "vas", "va", "allons", "allez", "vont"],
        "imparfait": ["allais", "allais", "allait", "allions", "alliez", "allaient"],
        "futur": ["irai", "iras", "ira", "irons", "irez", "iront"],
    },
    "faire": {
        "présent": ["fais", "fais", "fait", "faisons", "faites", "font"],
        "imparfait": ["faisais", "faisais", "faisait", "faisions", "faisiez", "faisaient"],
        "futur": ["ferai", "feras", "fera", "ferons", "ferez", "feront"],
    },
    "parler": {
        "présent": ["parle", "parles", "parle", "parlons", "parlez", "parlent"],
        "imparfait": ["parlais", "parlais", "parlait", "parlions", "parliez", "parlaient"],
        "futur": ["parlerai", "parleras", "parlera", "parlerons", "parlerez", "parleront"],
    },
    "finir": {
        "présent": ["finis", "finis", "finit", "finissons", "finissez", "finissent"],
        "imparfait": ["finissais", "finissais", "finissait", "finissions",
                      "finissiez", "finissaient"],
        "futur": ["finirai", "finiras", "finira", "finirons", "finirez", "finiront"],
    },
}


@generator("conjugaison", "Conjugaison", PRIM_COL, "francais")
def conjugaison():
    verbe = pick(list(_CONJ))
    temps = pick(list(_CONJ[verbe]))
    i = pick(range(6))
    pron = _PRON[i]
    forme = _CONJ[verbe][temps][i]
    # pronom d'affichage simple pour la reponse
    base = pron.split("/")[0]
    elide = base in ("je",) and forme[0].lower() in "aeéèêiouh"
    aff = ("j'" if elide else base + " ") + forme
    return Exercise("conjugaison", "Conjugaison", PRIM_COL, "francais",
                    f"Conjugue « {verbe} » au {temps}, à la personne : « {pron} ».",
                    aff, [f"{verbe} ({temps}) : {pron} → {aff}"])


# --------------------------------------------------------------------------
# Pluriel des noms
# --------------------------------------------------------------------------
_PLURIEL = [
    ("un cheval", "des chevaux", "-al → -aux"),
    ("un journal", "des journaux", "-al → -aux"),
    ("un animal", "des animaux", "-al → -aux"),
    ("un bal", "des bals", "exception : -al → -als"),
    ("un carnaval", "des carnavals", "exception : -al → -als"),
    ("un jeu", "des jeux", "-eu → -eux"),
    ("un feu", "des feux", "-eu → -eux"),
    ("un gâteau", "des gâteaux", "-eau → -eaux"),
    ("un bateau", "des bateaux", "-eau → -eaux"),
    ("un genou", "des genoux", "exception : -ou → -oux"),
    ("un bijou", "des bijoux", "exception : -ou → -oux"),
    ("un clou", "des clous", "-ou → -ous (régulier)"),
    ("un nez", "des nez", "-z : invariable"),
    ("une croix", "des croix", "-x : invariable"),
    ("un œil", "des yeux", "pluriel irrégulier"),
]


@generator("pluriel_noms", "Pluriel des noms", PRIM_COL, "francais")
def pluriel_noms():
    sing, plur, regle = pick(_PLURIEL)
    return Exercise("pluriel_noms", "Pluriel des noms", PRIM_COL, "francais",
                    f"Mets au pluriel : {sing}", plur, [regle])


# --------------------------------------------------------------------------
# Accord de l'adjectif
# --------------------------------------------------------------------------
_ACCORD = [
    ("une robe", "vert", "verte"),
    ("des voitures", "rouge", "rouges"),
    ("une table", "rond", "ronde"),
    ("une porte", "blanc", "blanche"),
    ("des chiens", "gentil", "gentils"),
    ("une leçon", "long", "longue"),
    ("des filles", "heureux", "heureuses"),
    ("une fleur", "beau", "belle"),
    ("des garçons", "petit", "petits"),
    ("une histoire", "nouveau", "nouvelle"),
    ("des chats", "noir", "noirs"),
    ("une chemise", "neuf", "neuve"),
]


@generator("accord_adjectif", "Accord de l'adjectif", PRIM_COL, "francais")
def accord_adjectif():
    nom, adj, accorde = pick(_ACCORD)
    return Exercise("accord_adjectif", "Accord de l'adjectif", PRIM_COL, "francais",
                    f"Accorde l'adjectif : {nom} ({adj}).", accorde,
                    [f"{nom} → {nom} {accorde}"])


# --------------------------------------------------------------------------
# Classe grammaticale (nature des mots)
# --------------------------------------------------------------------------
_CLASSE = [
    ("rapidement", "adverbe"),
    ("doucement", "adverbe"),
    ("maison", "nom commun"),
    ("Paris", "nom propre"),
    ("manger", "verbe"),
    ("courir", "verbe"),
    ("beau", "adjectif qualificatif"),
    ("rouge", "adjectif qualificatif"),
    ("il", "pronom personnel"),
    ("elle", "pronom personnel"),
    ("le", "déterminant (article)"),
    ("trois", "déterminant numéral"),
    ("et", "conjonction de coordination"),
    ("sous", "préposition"),
    ("dans", "préposition"),
]


@generator("classe_grammaticale", "Nature des mots", ["college"], "francais")
def classe_grammaticale():
    mot, classe = pick(_CLASSE)
    return Exercise("classe_grammaticale", "Nature des mots", ["college"], "francais",
                    f"Donne la classe grammaticale du mot : « {mot} ».", classe,
                    [f"« {mot} » → {classe}"])
