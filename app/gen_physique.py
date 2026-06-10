"""Generateurs d'exercices de physique-chimie, par niveau.

Memes principes : nombres propres, formules de base, reflexes de calcul.
Chaque grandeur utilise des valeurs qui tombent juste.
"""
from __future__ import annotations

from .core import Exercise, generator, ri, nz, pick, fr


@generator("conversion", "Conversion d'unites", ["3e", "2nde"], "physique")
def conversion():
    kind = pick([
        ("km", "m", 1000), ("m", "cm", 100), ("L", "mL", 1000),
        ("kg", "g", 1000), ("h", "min", 60), ("min", "s", 60),
    ])
    src, dst, fac = kind
    val = ri(2, 9)
    return Exercise("conversion", "Conversion d'unites", ["3e", "2nde"], "physique",
                    f"Convertis {val} {src} en {dst}.", f"{val*fac} {dst}",
                    [f"1 {src} = {fac} {dst}",
                     f"{val} × {fac} = {val*fac} {dst}"])


@generator("vitesse", "Vitesse v = d/t", ["3e", "2nde", "1ere"], "physique")
def vitesse():
    v = pick([5, 10, 15, 20, 25])    # m/s
    t = ri(2, 12)                    # s
    d = v * t
    return Exercise("vitesse", "Vitesse v = d/t", ["3e", "2nde", "1ere"], "physique",
                    f"Un mobile parcourt {d} m en {t} s. Calcule sa vitesse (m/s).",
                    f"{v} m/s",
                    ["v = d / t",
                     f"v = {d} / {t} = {v} m/s"])


@generator("ohm", "Loi d'Ohm U = R·I", ["3e", "2nde"], "physique")
def ohm():
    r = pick([10, 20, 50, 100, 200])  # ohms
    i = pick([0.1, 0.2, 0.5, 1, 2])   # A
    u = r * i
    return Exercise("ohm", "Loi d'Ohm U = R·I", ["3e", "2nde"], "physique",
                    f"Resistance R = {r} Ω parcourue par I = {fr(i)} A. Calcule U (V).",
                    f"{fr(u)} V",
                    ["U = R × I",
                     f"U = {r} × {fr(i)} = {fr(u)} V"])


@generator("puissance_elec", "Puissance P = U·I", ["3e", "2nde"], "physique")
def puissance_elec():
    u = pick([5, 6, 12, 24, 230])
    i = pick([0.5, 1, 2, 3])
    p = u * i
    return Exercise("puissance_elec", "Puissance P = U·I", ["3e", "2nde"], "physique",
                    f"Un appareil sous U = {u} V est traverse par I = {fr(i)} A. "
                    f"Calcule la puissance P (W).", f"{fr(p)} W",
                    ["P = U × I",
                     f"P = {u} × {fr(i)} = {fr(p)} W"])


@generator("masse_vol", "Masse volumique rho = m/V", ["2nde", "1ere"], "physique")
def masse_vol():
    rho = pick([2, 5, 8, 10])   # g/cm3
    v = ri(2, 12)               # cm3
    m = rho * v
    return Exercise("masse_vol", "Masse volumique rho = m/V", ["2nde", "1ere"], "physique",
                    f"Un objet de masse {m} g occupe un volume de {v} cm³. "
                    f"Calcule la masse volumique (g/cm³).", f"{rho} g/cm³",
                    ["rho = m / V",
                     f"rho = {m} / {v} = {rho} g/cm³"])


@generator("concentration", "Concentration c = n/V", ["2nde", "1ere"], "physique")
def concentration():
    n = pick([0.1, 0.2, 0.5, 1, 2])  # mol
    v = pick([0.5, 1, 2, 4])         # L
    c = n / v
    return Exercise("concentration", "Concentration c = n/V", ["2nde", "1ere"], "physique",
                    f"On dissout {fr(n)} mol dans {fr(v)} L. Calcule la concentration (mol/L).",
                    f"{fr(c)} mol/L",
                    ["c = n / V",
                     f"c = {fr(n)} / {fr(v)} = {fr(c)} mol/L"])


@generator("energie_cin", "Energie cinetique Ec = 1/2 m v^2", ["1ere", "term"], "physique")
def energie_cin():
    m = pick([2, 4, 10, 50, 100])  # kg
    v = pick([2, 4, 6, 10])        # m/s
    ec = 0.5 * m * v * v
    return Exercise("energie_cin", "Energie cinetique Ec = 1/2 m v^2",
                    ["1ere", "term"], "physique",
                    f"Masse m = {m} kg, vitesse v = {v} m/s. Calcule Ec (J).",
                    f"{fr(ec)} J",
                    ["Ec = (1/2)·m·v²",
                     f"Ec = 0,5 × {m} × {v}² = 0,5 × {m} × {v*v} = {fr(ec)} J"])


@generator("ondes", "Onde v = lambda × f", ["1ere", "term"], "physique")
def ondes():
    lam = pick([2, 5, 0.5, 10])    # m
    f = pick([10, 20, 50, 100])    # Hz
    v = lam * f
    return Exercise("ondes", "Onde v = lambda × f", ["1ere", "term"], "physique",
                    f"Longueur d'onde λ = {fr(lam)} m, frequence f = {f} Hz. "
                    f"Calcule la celerite v (m/s).", f"{fr(v)} m/s",
                    ["v = λ × f",
                     f"v = {fr(lam)} × {f} = {fr(v)} m/s"])


@generator("periode", "Periode T = 1/f", ["1ere", "term"], "physique")
def periode():
    f = pick([2, 4, 5, 10, 20, 50, 100])  # Hz
    t = 1 / f
    return Exercise("periode", "Periode T = 1/f", ["1ere", "term"], "physique",
                    f"Un signal a une frequence f = {f} Hz. Calcule sa periode T (s).",
                    f"{fr(t)} s",
                    ["T = 1 / f",
                     f"T = 1 / {f} = {fr(t)} s"])
