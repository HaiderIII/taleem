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
