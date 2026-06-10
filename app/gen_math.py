"""Generateurs d'exercices de mathematiques, par niveau.

Objectif : reflexes de calcul. Les nombres sont choisis pour rester
"calcul mental compatible" (resultats propres, fractions reductibles,
discriminants carres parfaits, triplets de Pythagore, etc.).
"""
from __future__ import annotations

from math import isqrt

from .core import (
    Exercise, generator, ri, nz, sign, pick, simplify, ffmt, fr,
    sup, pm, join_terms, X2, X3,
)


# ==========================================================================
# 3e — fondations
# ==========================================================================
@generator("priorites", "Priorites operatoires", ["3e"], "math")
def priorites():
    a, b, c = ri(2, 9), ri(2, 9), ri(2, 9)
    res = a + b * c
    return Exercise("priorites", "Priorites operatoires", ["3e"], "math",
                    f"Calcule : {a} + {b} × {c}", str(res),
                    [f"On fait la multiplication d'abord : {b} × {c} = {b*c}",
                     f"Puis {a} + {b*c} = {res}"])


@generator("frac_add", "Addition de fractions", ["3e", "2nde"], "math")
def frac_add():
    d1, d2 = ri(2, 9), ri(2, 9)
    n1, n2 = ri(1, 9), ri(1, 9)
    num = n1 * d2 + n2 * d1
    den = d1 * d2
    return Exercise("frac_add", "Addition de fractions", ["3e", "2nde"], "math",
                    f"Calcule et simplifie : {n1}/{d1} + {n2}/{d2}", ffmt(num, den),
                    [f"Denominateur commun {den} : {n1*d2}/{den} + {n2*d1}/{den}",
                     f"= {num}/{den} = {ffmt(num, den)}"])


@generator("frac_mult", "Multiplication de fractions", ["3e", "2nde"], "math")
def frac_mult():
    n1, d1, n2, d2 = ri(1, 9), ri(2, 9), ri(1, 9), ri(2, 9)
    while n1 == d1 or n2 == d2:        # evite les fractions egales a 1
        n1, d1, n2, d2 = ri(1, 9), ri(2, 9), ri(1, 9), ri(2, 9)
    return Exercise("frac_mult", "Multiplication de fractions", ["3e", "2nde"], "math",
                    f"Calcule et simplifie : {n1}/{d1} × {n2}/{d2}", ffmt(n1*n2, d1*d2),
                    [f"On multiplie : {n1*n2}/{d1*d2}",
                     f"= {ffmt(n1*n2, d1*d2)}"])


@generator("puissances", "Puissances", ["3e", "2nde"], "math")
def puissances():
    base = ri(2, 6)
    n = ri(2, 4)
    return Exercise("puissances", "Puissances", ["3e", "2nde"], "math",
                    f"Calcule : {base}{sup(n)}", str(base ** n),
                    [f"{base}{sup(n)} = " + " × ".join([str(base)] * n) + f" = {base**n}"])


@generator("distributivite", "Developper k(ax+b)", ["3e"], "math")
def distributivite():
    k, a, b = nz(2, 6), nz(-5, 5), nz(-9, 9)
    inner = join_terms([(a, "x"), (b, "")])
    return Exercise("distributivite", "Developper k(ax+b)", ["3e"], "math",
                    f"Developpe : {k}({inner})",
                    join_terms([(k*a, "x"), (k*b, "")]),
                    [f"{k} × {a}x = {k*a}x ; {k} × ({b}) = {k*b}",
                     f"= {join_terms([(k*a, 'x'), (k*b, '')])}"])


@generator("identite_carre", "Developper (x+a)^2", ["3e", "2nde"], "math")
def identite_carre():
    a = nz(-6, 6)
    return Exercise("identite_carre", "Developper (x+a)^2", ["3e", "2nde"], "math",
                    f"Developpe : (x {pm(a)}){sup(2)}",
                    join_terms([(1, X2), (2*a, "x"), (a*a, "")]),
                    [f"(a+b)² = a² + 2ab + b² avec a=x, b={a}",
                     f"= {join_terms([(1, X2), (2*a, 'x'), (a*a, '')])}"])


@generator("equation1", "Equation du 1er degre", ["3e", "2nde"], "math")
def equation1():
    x = nz(-8, 8)
    a = nz(2, 6)
    b = nz(-9, 9)
    c = a * x + b
    return Exercise("equation1", "Equation du 1er degre", ["3e", "2nde"], "math",
                    f"Resous : {a}x {pm(b)} = {c}", f"x = {x}",
                    [f"{a}x = {c} {pm(-b)} = {c-b}",
                     f"x = {c-b}/{a} = {x}"])


@generator("pythagore", "Theoreme de Pythagore", ["3e", "2nde"], "math")
def pythagore():
    a, b, c = pick([(3, 4, 5), (6, 8, 10), (5, 12, 13), (8, 15, 17),
                    (9, 12, 15), (7, 24, 25), (20, 21, 29)])
    return Exercise("pythagore", "Theoreme de Pythagore", ["3e", "2nde"], "math",
                    f"Triangle rectangle en A, AB = {a}, AC = {b}. Calcule BC.", str(c),
                    [f"BC² = AB² + AC² = {a}² + {b}² = {a*a} + {b*b} = {a*a+b*b}",
                     f"BC = √{a*a+b*b} = {c}"])


@generator("pourcentage", "Pourcentage d'un nombre", ["3e", "2nde"], "math")
def pourcentage():
    p = pick([5, 10, 20, 25, 50, 75])
    base = ri(1, 12) * 20
    res = base * p // 100
    return Exercise("pourcentage", "Pourcentage d'un nombre", ["3e", "2nde"], "math",
                    f"Calcule {p}% de {base}", str(res),
                    [f"{p}% = {p}/100", f"{base} × {p}/100 = {res}"])


# ==========================================================================
# 2nde — calcul litteral et fonctions
# ==========================================================================
@generator("dev_double", "Developper (x+a)(x+b)", ["2nde"], "math")
def dev_double():
    a, b = nz(-6, 6), nz(-6, 6)
    return Exercise("dev_double", "Developper (x+a)(x+b)", ["2nde"], "math",
                    f"Developpe : (x {pm(a)})(x {pm(b)})",
                    join_terms([(1, X2), (a+b, "x"), (a*b, "")]),
                    [f"x·x + x·({b}) + ({a})·x + ({a})·({b})",
                     f"= {join_terms([(1, X2), (a+b, 'x'), (a*b, '')])}"])


@generator("identite_axb", "Developper (ax+b)^2", ["2nde", "1ere"], "math")
def identite_axb():
    a, b = nz(2, 4), nz(-5, 5)
    return Exercise("identite_axb", "Developper (ax+b)^2", ["2nde", "1ere"], "math",
                    f"Developpe : ({join_terms([(a, 'x'), (b, '')])}){sup(2)}",
                    join_terms([(a*a, X2), (2*a*b, "x"), (b*b, "")]),
                    [f"(a+b)² = a² + 2ab + b² avec a={a}x, b={b}",
                     f"= {join_terms([(a*a, X2), (2*a*b, 'x'), (b*b, '')])}"])


@generator("diff_carres", "Factoriser a^2 - b^2", ["2nde"], "math")
def diff_carres():
    a = ri(2, 9)
    return Exercise("diff_carres", "Factoriser a^2 - b^2", ["2nde"], "math",
                    f"Factorise : {X2} - {a*a}",
                    f"(x - {a})(x + {a})",
                    [f"{a*a} = {a}², donc x² - {a}² = (x-{a})(x+{a})"])


@generator("racine_simpl", "Simplifier une racine", ["2nde", "1ere"], "math")
def racine_simpl():
    k = ri(2, 6)
    n = pick([2, 3, 5, 6, 7, 10, 11])
    return Exercise("racine_simpl", "Simplifier une racine", ["2nde", "1ere"], "math",
                    f"Simplifie : √{k*k*n}", f"{k}√{n}",
                    [f"{k*k*n} = {k*k} × {n} = {k}² × {n}",
                     f"√{k*k*n} = {k}√{n}"])


@generator("eq_produit", "Equation produit nul", ["2nde", "1ere"], "math")
def eq_produit():
    a, b = nz(-7, 7), nz(-7, 7)
    return Exercise("eq_produit", "Equation produit nul", ["2nde", "1ere"], "math",
                    f"Resous : (x {pm(-a)})(x {pm(-b)}) = 0",
                    f"x = {a} ou x = {b}",
                    ["Un produit est nul si l'un des facteurs est nul.",
                     f"x - {a} = 0  ou  x - {b} = 0  ->  x = {a} ou x = {b}"])


@generator("fonction_image", "Image par une fonction affine", ["2nde"], "math")
def fonction_image():
    a, b = nz(-5, 5), nz(-9, 9)
    v = nz(-6, 6)
    res = a * v + b
    return Exercise("fonction_image", "Image par une fonction affine", ["2nde"], "math",
                    f"Soit f(x) = {join_terms([(a, 'x'), (b, '')])}. Calcule f({v}).",
                    str(res),
                    [f"f({v}) = {a}×({v}) {pm(b)} = {a*v} {pm(b)} = {res}"])


@generator("fonction_antecedent", "Antecedent (fonction affine)", ["2nde"], "math")
def fonction_antecedent():
    a, b = nz(2, 5), nz(-9, 9)
    x = nz(-6, 6)
    y = a * x + b
    return Exercise("fonction_antecedent", "Antecedent (fonction affine)", ["2nde"], "math",
                    f"Soit f(x) = {join_terms([(a, 'x'), (b, '')])}. "
                    f"Quel est l'antecedent de {y} ?", f"x = {x}",
                    [f"On resout {a}x {pm(b)} = {y}",
                     f"{a}x = {y-b}  ->  x = {x}"])


@generator("coef_directeur", "Coefficient directeur", ["2nde"], "math")
def coef_directeur():
    x1, x2 = ri(-4, 0), ri(1, 5)
    a = nz(-4, 4)
    b = nz(-6, 6)
    y1, y2 = a * x1 + b, a * x2 + b
    return Exercise("coef_directeur", "Coefficient directeur", ["2nde"], "math",
                    f"Droite passant par A({x1} ; {y1}) et B({x2} ; {y2}). "
                    f"Calcule le coefficient directeur.", str(a),
                    [f"a = (yB - yA)/(xB - xA) = ({y2} - ({y1}))/({x2} - ({x1}))",
                     f"= {y2-y1}/{x2-x1} = {a}"])


@generator("evolution", "Coefficient multiplicateur", ["2nde", "1ere"], "math")
def evolution():
    p = pick([5, 10, 15, 20, 25, 50])
    hausse = pick([True, False])
    coef = 1 + p/100 if hausse else 1 - p/100
    sens = "augmente" if hausse else "diminue"
    return Exercise("evolution", "Coefficient multiplicateur", ["2nde", "1ere"], "math",
                    f"Un prix {sens} de {p}%. Donne le coefficient multiplicateur.",
                    fr(coef),
                    [f"{sens} de {p}% -> coefficient = 1 {'+' if hausse else '-'} {p}/100 = {fr(coef)}"])


# ==========================================================================
# 1ere — derivation, second degre, suites
# ==========================================================================
@generator("derivee_poly", "Deriver un polynome", ["1ere", "term"], "math")
def derivee_poly():
    a, b, c, d = nz(1, 4), nz(-5, 5), nz(-6, 6), nz(-9, 9)
    f = join_terms([(a, X3), (b, X2), (c, "x"), (d, "")])
    fp = join_terms([(3*a, X2), (2*b, "x"), (c, "")])
    return Exercise("derivee_poly", "Deriver un polynome", ["1ere", "term"], "math",
                    f"Derive : f(x) = {f}", f"f'(x) = {fp}",
                    ["(xⁿ)' = n·xⁿ⁻¹",
                     f"f'(x) = {fp}"])


@generator("second_degre", "Resoudre ax^2+bx+c=0", ["1ere", "term"], "math")
def second_degre():
    a = nz(1, 3)
    r1, r2 = nz(-6, 6), nz(-6, 6)
    b = -a * (r1 + r2)
    c = a * r1 * r2
    delta = b*b - 4*a*c
    expr = join_terms([(a, X2), (b, "x"), (c, "")])
    sols = f"x = {r1}" if r1 == r2 else f"x = {min(r1,r2)} ou x = {max(r1,r2)}"
    return Exercise("second_degre", "Resoudre ax^2+bx+c=0", ["1ere", "term"], "math",
                    f"Resous : {expr} = 0", sols,
                    [f"Δ = b² - 4ac = ({b})² - 4×{a}×({c}) = {delta}",
                     f"√Δ = {isqrt(delta)}",
                     f"x = (-b ± √Δ)/(2a)  ->  {sols}"])


@generator("forme_canonique", "Forme canonique", ["1ere"], "math")
def forme_canonique():
    alpha = nz(-5, 5)
    beta = nz(-6, 6)
    # f(x) = (x - alpha)^2 + beta  -> developpee
    b = -2 * alpha
    c = alpha * alpha + beta
    dev = join_terms([(1, X2), (b, "x"), (c, "")])
    return Exercise("forme_canonique", "Forme canonique", ["1ere"], "math",
                    f"Mets sous forme canonique : f(x) = {dev}",
                    f"(x {pm(-alpha)}){sup(2)} {pm(beta)}",
                    [f"alpha = -b/2 = {alpha} ; beta = f(alpha) = {beta}",
                     f"f(x) = (x {pm(-alpha)})² {pm(beta)}"])


@generator("suite_arith", "Suite arithmetique", ["1ere", "term"], "math")
def suite_arith():
    u0 = nz(-5, 8)
    r = nz(-4, 5)
    n = ri(4, 12)
    un = u0 + n * r
    return Exercise("suite_arith", "Suite arithmetique", ["1ere", "term"], "math",
                    f"Suite arithmetique : u0 = {u0}, raison r = {r}. Calcule u{sup(n)}.",
                    str(un),
                    [f"u_n = u0 + n·r = {u0} + {n}×({r})",
                     f"u{sup(n)} = {un}"])


@generator("suite_geo", "Suite geometrique", ["1ere", "term"], "math")
def suite_geo():
    u0 = nz(1, 5)
    q = pick([2, 3, 5, 10])
    n = ri(2, 5)
    un = u0 * q ** n
    return Exercise("suite_geo", "Suite geometrique", ["1ere", "term"], "math",
                    f"Suite geometrique : u0 = {u0}, raison q = {q}. Calcule u{sup(n)}.",
                    str(un),
                    [f"u_n = u0 × qⁿ = {u0} × {q}{sup(n)}",
                     f"u{sup(n)} = {un}"])


# ==========================================================================
# Terminale — derivees avancees, exp/ln, primitives, integrales, limites
# ==========================================================================
@generator("derivee_composee", "Deriver une composee", ["term"], "math")
def derivee_composee():
    a, b = nz(2, 5), nz(-5, 5)
    kind = pick(["exp", "ln", "puiss"])
    inner = join_terms([(a, "x"), (b, "")])
    if kind == "exp":
        q = f"f(x) = e^({inner})"
        ans = f"f'(x) = {a}·e^({inner})"
        step = "(e^u)' = u'·e^u"
    elif kind == "ln":
        q = f"f(x) = ln({inner})"
        ans = f"f'(x) = {a}/({inner})"
        step = "(ln u)' = u'/u"
    else:
        n = ri(3, 5)
        q = f"f(x) = ({inner}){sup(n)}"
        ans = f"f'(x) = {n*a}·({inner}){sup(n-1)}"
        step = "(uⁿ)' = n·u'·uⁿ⁻¹"
    return Exercise("derivee_composee", "Deriver une composee", ["term"], "math",
                    f"Derive : {q}", ans, [step, ans])


@generator("eq_exp_ln", "Equation exp / ln", ["term"], "math")
def eq_exp_ln():
    kind = pick(["exp", "ln"])
    n = nz(-4, 6)
    if kind == "exp":
        return Exercise("eq_exp_ln", "Equation exp / ln", ["term"], "math",
                        f"Resous : e^(2x) = e^{sup(2*n)}", f"x = {n}",
                        ["e^a = e^b  <=>  a = b",
                         f"2x = {2*n}  ->  x = {n}"])
    return Exercise("eq_exp_ln", "Equation exp / ln", ["term"], "math",
                    f"Resous : ln(x) = {n}", f"x = e^{sup(n)}",
                    ["ln(x) = a  <=>  x = e^a",
                     f"x = e^{sup(n)}"])


@generator("primitive_poly", "Primitive d'un polynome", ["term"], "math")
def primitive_poly():
    # coefs choisis pour une primitive a coefficients entiers
    a3 = pick([3, 6, 9]) * sign()   # -> x^3 coef entier
    a1 = pick([2, 4, 6]) * sign()   # -> x^2 coef entier
    a0 = nz(-6, 6)
    f = join_terms([(a3, X2), (a1, "x"), (a0, "")])
    F = join_terms([(a3 // 3, X3), (a1 // 2, X2), (a0, "x")])
    return Exercise("primitive_poly", "Primitive d'un polynome", ["term"], "math",
                    f"Donne une primitive de f(x) = {f}", f"F(x) = {F} + C",
                    ["∫xⁿ = xⁿ⁺¹/(n+1)",
                     f"F(x) = {F} + C"])


@generator("integrale_poly", "Integrale d'un polynome", ["term"], "math")
def integrale_poly():
    a1 = pick([2, 4, 6])
    a0 = nz(-5, 5)
    bsup = ri(1, 4)
    # int_0^b (a1 x + a0) dx = (a1/2) b^2 + a0 b
    val = (a1 // 2) * bsup * bsup + a0 * bsup
    f = join_terms([(a1, "x"), (a0, "")])
    return Exercise("integrale_poly", "Integrale d'un polynome", ["term"], "math",
                    f"Calcule : ∫ de 0 a {bsup} de ({f}) dx", str(val),
                    [f"Primitive : {join_terms([(a1//2, X2), (a0, 'x')])}",
                     f"F({bsup}) - F(0) = {val}"])


@generator("limite_poly", "Limite d'un polynome", ["term"], "math")
def limite_poly():
    a = nz(-4, 4)
    deg = pick([2, 3])
    suf = X2 if deg == 2 else X3
    f = join_terms([(a, suf), (nz(-5, 5), "x"), (nz(-9, 9), "")])
    inf = pick(["+∞", "-∞"])
    # terme dominant a*x^deg
    if inf == "+∞":
        lim = "+∞" if a > 0 else "-∞"
    else:
        if deg % 2 == 0:
            lim = "+∞" if a > 0 else "-∞"
        else:
            lim = "-∞" if a > 0 else "+∞"
    return Exercise("limite_poly", "Limite d'un polynome", ["term"], "math",
                    f"Calcule la limite en {inf} de f(x) = {f}", lim,
                    [f"En l'infini, on garde le terme dominant : {a}{suf}",
                     f"limite = {lim}"])


# ==========================================================================
# Inspires du livret de liaison Premiere -> Terminale (spe maths)
# ==========================================================================

# --- Calcul numerique : radicaux, conjugue, puissances --------------------
@generator("radicaux_somme", "Somme de radicaux", ["1ere", "term"], "math")
def radicaux_somme():
    p = pick([2, 3, 5, 6, 7])
    c1, a1 = ri(2, 5), ri(2, 5)
    c2, a2 = ri(1, 4), ri(2, 4)
    v1, v2 = a1*a1*p, a2*a2*p
    s1, s2 = c1*a1, c2*a2
    op = pick([1, -1])
    if op == -1 and s1 < s2:        # garder un resultat positif
        c1, a1, v1, s1, c2, a2, v2, s2 = c2, a2, v2, s2, c1, a1, v1, s1
    res = s1 + op * s2
    qs = "+" if op == 1 else "-"
    return Exercise("radicaux_somme", "Somme de radicaux", ["1ere", "term"], "math",
                    f"Ecris sous la forme a√{p} : {c1}√{v1} {qs} {c2}√{v2}",
                    f"{res}√{p}",
                    [f"{c1}√{v1} = {c1}×{a1}√{p} = {s1}√{p} ; {c2}√{v2} = {s2}√{p}",
                     f"= ({s1} {qs} {s2})√{p} = {res}√{p}"])


@generator("conjugue", "Quantite conjuguee", ["1ere", "term"], "math")
def conjugue():
    b = pick([2, 3, 5, 6, 7])
    a = ri(3, 6)
    num = a*a - b
    return Exercise("conjugue", "Quantite conjuguee", ["1ere", "term"], "math",
                    f"Ecris sans radical au denominateur : {num}/({a} + √{b})",
                    f"{a} - √{b}",
                    [f"On multiplie par la conjuguee ({a} - √{b}) :",
                     f"denominateur = {a}² - {b} = {num}",
                     f"= {num}({a} - √{b})/{num} = {a} - √{b}"])


@generator("puiss_quotient", "Quotient de puissances", ["1ere", "term"], "math")
def puiss_quotient():
    base = pick([2, 3, 5])
    e1, e2, e3 = ri(2, 6), nz(-3, 4), ri(1, 5)
    k = e1 + e2 - e3
    if k >= 0:
        ans = str(base ** k) if k <= 5 else f"{base}{sup(k)}"
    else:
        ans = f"1/{base}{sup(-k)}"
    return Exercise("puiss_quotient", "Quotient de puissances", ["1ere", "term"], "math",
                    f"Ecris sous forme d'une puissance de {base} : "
                    f"{base}{sup(e1)} × {base}{sup(e2)} / {base}{sup(e3)}", ans,
                    [f"On additionne/soustrait les exposants : {e1} + ({e2}) - {e3} = {k}",
                     f"= {base}{sup(k)} = {ans}"])


# --- Calcul litteral : developpement, factorisation, fractions ------------
@generator("dev_mixte", "Developper (identite + produit)", ["1ere"], "math")
def dev_mixte():
    k = pick([1, 2, 3])
    a, b = nz(2, 4), nz(-4, 4)
    c, d = nz(-4, 4), nz(-4, 4)
    e, f = nz(-4, 4), nz(-4, 4)
    # k(ax+b)^2 - (cx+d)(ex+f)
    A2 = k*a*a - c*e
    A1 = 2*k*a*b - (c*f + d*e)
    A0 = k*b*b - d*f
    expr = f"{k if k != 1 else ''}({join_terms([(a, 'x'), (b, '')])}){sup(2)} " \
           f"- ({join_terms([(c, 'x'), (d, '')])})({join_terms([(e, 'x'), (f, '')])})"
    return Exercise("dev_mixte", "Developper (identite + produit)", ["1ere"], "math",
                    f"Developpe et reduis : {expr}",
                    join_terms([(A2, X2), (A1, "x"), (A0, "")]),
                    ["On developpe le carre, puis le produit, et on reduit.",
                     f"= {join_terms([(A2, X2), (A1, 'x'), (A0, '')])}"])


@generator("facto_commun", "Factoriser (facteur commun)", ["1ere"], "math")
def facto_commun():
    a, b = ri(2, 5), nz(-3, 3)
    p, q = nz(1, 4), ri(2, 3)
    fac = f"{a}x {pm(b)}"
    expr = f"{q}({fac}){sup(2)} + {join_terms([(p*a, 'x'), (p*b, '')])}"
    inner = join_terms([(q*a, "x"), (q*b + p, "")])
    return Exercise("facto_commun", "Factoriser (facteur commun)", ["1ere"], "math",
                    f"Factorise : {expr}", f"({fac})({inner})",
                    [f"Facteur commun ({fac}) : {q}({fac})² + {p}({fac})",
                     f"= ({fac})({q}({fac}) + {p}) = ({fac})({inner})"])


@generator("facto_diff2", "Factoriser a²x² - (cx+d)²", ["1ere"], "math")
def facto_diff2():
    m = ri(3, 7)
    c, d = nz(1, 4), nz(1, 5)
    if c >= m:                       # eviter coefficient nul
        c = m - 1
    f1 = join_terms([(m + c, "x"), (d, "")])
    f2 = join_terms([(m - c, "x"), (-d, "")])
    return Exercise("facto_diff2", "Factoriser a²x² - (cx+d)²", ["1ere"], "math",
                    f"Factorise : {m*m}{X2} - ({join_terms([(c, 'x'), (d, '')])}){sup(2)}",
                    f"({f1})({f2})",
                    [f"{m*m}x² = ({m}x)², on reconnait A² - B² = (A+B)(A-B)",
                     f"= (({m}x) + ({join_terms([(c, 'x'), (d, '')])}))"
                     f"(({m}x) - ({join_terms([(c, 'x'), (d, '')])}))",
                     f"= ({f1})({f2})"])


@generator("reduire_frac", "Reduire au meme denominateur", ["1ere"], "math")
def reduire_frac():
    k = nz(2, 6)
    n = nz(-9, 9)
    a, b = nz(1, 4), nz(-6, 6)
    den = f"{join_terms([(a, 'x'), (b, '')])}"
    num = join_terms([(k*a, "x"), (k*b + n, "")])
    sgn = "+" if n > 0 else "-"
    return Exercise("reduire_frac", "Reduire au meme denominateur", ["1ere"], "math",
                    f"Ecris sous forme d'une seule fraction : {k} {sgn} {abs(n)}/({den})",
                    f"({num})/({den})",
                    [f"{k} = {k}({den})/({den})",
                     f"= ({k}({den}) {sgn} {abs(n)})/({den}) = ({num})/({den})"])


# --- Equations / inequations ---------------------------------------------
@generator("eq_rationnelle", "Equation rationnelle", ["term"], "math")
def eq_rationnelle():
    a = nz(-5, 5)
    c = ri(2, 6)
    x1, x2 = -a + c, -a - c
    return Exercise("eq_rationnelle", "Equation rationnelle", ["term"], "math",
                    f"Resous : x {pm(a)} = {c*c}/(x {pm(a)})",
                    f"x = {x1} ou x = {x2}",
                    [f"Valeur interdite : x ≠ {-a}",
                     f"(x {pm(a)})² = {c*c}  ->  x {pm(a)} = {c} ou {-c}",
                     f"x = {x1} ou x = {x2}"])


@generator("inequation_produit", "Inequation produit", ["1ere", "term"], "math")
def inequation_produit():
    r1 = nz(-6, 4)
    r2 = r1 + ri(1, 6)
    op = pick(["≤", "≥"])
    f = f"(x {pm(-r1)})(x {pm(-r2)})"
    if op == "≤":
        sol = f"S = [{r1} ; {r2}]"
    else:
        sol = f"S = ]-∞ ; {r1}] ∪ [{r2} ; +∞["
    return Exercise("inequation_produit", "Inequation produit", ["1ere", "term"], "math",
                    f"Resous : {f} {op} 0", sol,
                    [f"Racines : {r1} et {r2}. Tableau de signes (produit).",
                     sol])


@generator("inequation_second", "Inequation du second degre", ["term"], "math")
def inequation_second():
    r1 = nz(-5, 3)
    r2 = r1 + ri(1, 5)
    b, c = -(r1 + r2), r1 * r2
    op = pick(["≤", "≥"])
    expr = join_terms([(1, X2), (b, "x"), (c, "")])
    if op == "≤":
        sol = f"S = [{r1} ; {r2}]"
    else:
        sol = f"S = ]-∞ ; {r1}] ∪ [{r2} ; +∞["
    return Exercise("inequation_second", "Inequation du second degre", ["term"], "math",
                    f"Resous : {expr} {op} 0", sol,
                    [f"Racines {r1} et {r2}, parabole tournee vers le haut (a>0).",
                     sol])


# --- Exponentielle --------------------------------------------------------
@generator("exp_simplif", "Simplifier une expression exp", ["term"], "math")
def exp_simplif():
    a, b = nz(1, 3), nz(-3, 3)
    c, d = nz(1, 3), nz(-3, 3)
    e, f = nz(1, 3), nz(-3, 3)
    ex = join_terms([(a + c - e, "x"), (b + d - f, "")])
    ans = "1" if ex == "0" else f"e^({ex})"
    l1 = join_terms([(a, "x"), (b, "")])
    l2 = join_terms([(c, "x"), (d, "")])
    l3 = join_terms([(e, "x"), (f, "")])
    return Exercise("exp_simplif", "Simplifier une expression exp", ["term"], "math",
                    f"Simplifie : e^({l1}) × e^({l2}) / e^({l3})", ans,
                    ["e^a × e^b / e^c = e^(a+b-c)",
                     f"exposant : ({l1}) + ({l2}) - ({l3}) = {ex}", f"= {ans}"])


@generator("exp_factor", "Factoriser avec e^x", ["term"], "math")
def exp_factor():
    k = ri(2, 6)
    return Exercise("exp_factor", "Factoriser avec e^x", ["term"], "math",
                    f"Factorise : e^(2x) - {k}e^x", f"e^x(e^x - {k})",
                    ["e^(2x) = e^x × e^x, facteur commun e^x",
                     f"= e^x(e^x - {k})"])


# --- Derivees produit / quotient -----------------------------------------
@generator("derivee_produit", "Deriver un produit (·e^x)", ["term"], "math")
def derivee_produit():
    a, b, c = nz(1, 3), nz(-4, 4), nz(-5, 5)
    P = join_terms([(a, X2), (b, "x"), (c, "")])
    Pp = join_terms([(a, X2), (2*a + b, "x"), (b + c, "")])
    return Exercise("derivee_produit", "Deriver un produit (·e^x)", ["term"], "math",
                    f"Derive : f(x) = ({P})e^x", f"f'(x) = ({Pp})e^x",
                    ["(u·v)' = u'v + uv', avec v = e^x (v' = e^x)",
                     f"f'(x) = (P' + P)e^x = ({Pp})e^x"])


@generator("derivee_quotient", "Deriver un quotient", ["term"], "math")
def derivee_quotient():
    a, b = nz(1, 5), nz(-6, 6)
    c, d = nz(1, 4), nz(-6, 6)
    num = a*d - b*c
    return Exercise("derivee_quotient", "Deriver un quotient", ["term"], "math",
                    f"Derive : f(x) = ({join_terms([(a, 'x'), (b, '')])})"
                    f"/({join_terms([(c, 'x'), (d, '')])})",
                    f"f'(x) = {num}/({join_terms([(c, 'x'), (d, '')])}){sup(2)}",
                    ["(u/v)' = (u'v - uv')/v²",
                     f"= ({a}({join_terms([(c, 'x'), (d, '')])}) "
                     f"- {c}({join_terms([(a, 'x'), (b, '')])}))/(...)²",
                     f"= {num}/({join_terms([(c, 'x'), (d, '')])})²"])


# --- Suites : sommes ------------------------------------------------------
@generator("somme_arith", "Somme d'une suite arithmetique", ["1ere", "term"], "math")
def somme_arith():
    u0 = nz(-4, 8)
    r = nz(-3, 4)
    n = ri(5, 12)
    S = (n + 1) * u0 + r * (n * (n + 1) // 2)
    return Exercise("somme_arith", "Somme d'une suite arithmetique", ["1ere", "term"], "math",
                    f"Suite arithmetique u0 = {u0}, r = {r}. "
                    f"Calcule S = u0 + u1 + ... + u{sup(n)}.", str(S),
                    [f"u{sup(n)} = {u0} + {n}×({r}) = {u0 + n*r}",
                     f"S = (n+1)(u0 + u_n)/2 = {n+1}×({u0} + {u0+n*r})/2 = {S}"])


@generator("somme_geo", "Somme d'une suite geometrique", ["1ere", "term"], "math")
def somme_geo():
    u0 = ri(1, 4)
    q = pick([2, 3])
    n = ri(2, 5)
    S = u0 * (q ** (n + 1) - 1) // (q - 1)
    return Exercise("somme_geo", "Somme d'une suite geometrique", ["1ere", "term"], "math",
                    f"Suite geometrique u0 = {u0}, q = {q}. "
                    f"Calcule S = u0 + u1 + ... + u{sup(n)}.", str(S),
                    [f"S = u0 × (1 - q^(n+1))/(1 - q) = {u0} × (1 - {q}{sup(n+1)})/(1 - {q})",
                     f"= {S}"])


# --- Geometrie reperee ----------------------------------------------------
@generator("distance_pts", "Distance entre deux points", ["1ere"], "math")
def distance_pts():
    dx, dy, dist = pick([(3, 4, 5), (6, 8, 10), (5, 12, 13), (8, 15, 17),
                         (9, 12, 15), (7, 24, 25)])
    dx *= sign()
    dy *= sign()
    xa, ya = ri(-4, 4), ri(-4, 4)
    xb, yb = xa + dx, ya + dy
    return Exercise("distance_pts", "Distance entre deux points", ["1ere"], "math",
                    f"A({xa} ; {ya}) et B({xb} ; {yb}). Calcule AB.", str(dist),
                    [f"AB = √((xB-xA)² + (yB-yA)²) = √(({dx})² + ({dy})²)",
                     f"= √{dx*dx + dy*dy} = {dist}"])


@generator("produit_scalaire", "Produit scalaire (coordonnees)", ["1ere", "term"], "math")
def produit_scalaire():
    x, y = nz(-6, 6), nz(-6, 6)
    xp, yp = nz(-6, 6), nz(-6, 6)
    res = x*xp + y*yp
    return Exercise("produit_scalaire", "Produit scalaire (coordonnees)", ["1ere", "term"], "math",
                    f"u({x} ; {y}) et v({xp} ; {yp}). Calcule u·v.", str(res),
                    [f"u·v = x·x' + y·y' = ({x})×({xp}) + ({y})×({yp})",
                     f"= {x*xp} + {y*yp} = {res}"])


@generator("traduction_equation", "Mise en equation (texte -> equation)",
           ["3e", "2nde"], "math")
def traduction_equation():
    coefname, coef = pick([("double", 2), ("triple", 3), ("quadruple", 4)])
    opword, opsign = pick([("augmente de", 1), ("diminue de", -1)])
    x = nz(-6, 9)
    b = ri(1, 12)
    c = coef * x + opsign * b
    eq = f"{coef}x {pm(opsign*b)} = {c}"
    return Exercise("traduction_equation", "Mise en equation (texte -> equation)",
                    ["3e", "2nde"], "math",
                    f"Traduis par une equation puis resous : "
                    f"« Le {coefname} d'un nombre, {opword} {b}, vaut {c}. »",
                    f"x = {x}",
                    [f"Equation : {eq}",
                     f"{coef}x = {c} {pm(-opsign*b)} = {c - opsign*b}",
                     f"x = {c - opsign*b} / {coef} = {x}"])


@generator("equation_droite", "Equation reduite d'une droite", ["1ere"], "math")
def equation_droite():
    m, p = nz(-3, 3), nz(-5, 5)
    xa = ri(-3, 0)
    xb = xa + ri(1, 4)
    ya, yb = m*xa + p, m*xb + p
    return Exercise("equation_droite", "Equation reduite d'une droite", ["1ere"], "math",
                    f"Determine l'equation reduite de (AB) avec "
                    f"A({xa} ; {ya}) et B({xb} ; {yb}).",
                    f"y = {join_terms([(m, 'x'), (p, '')])}",
                    [f"m = (yB - yA)/(xB - xA) = ({yb} - ({ya}))/({xb} - ({xa})) = {m}",
                     f"p : yA = m·xA + p -> p = {ya} - {m}×({xa}) = {p}",
                     f"y = {join_terms([(m, 'x'), (p, '')])}"])
