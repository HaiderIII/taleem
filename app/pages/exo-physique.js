/* ============================================================
   Banques d'exercices PHYSIQUE-CHIMIE (3e -> Terminale).
   Generatrices -> { pills, title, ctx, enonce, corr } (HTML).
   Reponses calculees avec les vraies formules. exo-engine.js requis.
   ============================================================ */
"use strict";

/* helpers locaux (fr / frFixed viennent de exo-engine.js) */
function donnees(s) { return `<div class="donnees">${s}</div>`; }
function ol(items) { return `<ol>${items.map(i => `<li>${i}</li>`).join("")}</ol>`; }
function p(s) { return `<p>${s}</p>`; }
function astuce(s) { return `<div class="astuce">${s}</div>`; }
function f1(s) { return `<span class="frml">${s}</span>`; }

const PHYS_BANKS = {};

/* ===================== TH1 — outils transversaux ===================== */
PHYS_BANKS.th1 = [
  function () {
    const v = ri(11, 18), L = pick([40, 45, 50]);
    const vk = v * 3.6, exces = vk > L, diff = Math.abs(vk - L);
    return {
      pills: ["3e"], title: "Le scooter et le radar", ctx: "vie réelle : sécurité routière",
      enonce: p(`Un scooter est flashé à ${f1(v + " m/s")} dans une zone limitée à ${f1(L + " km/h")}.`) +
        ol(["Convertis " + v + " m/s en km/h.", "Le scooter est-il en excès de vitesse ?",
          "De combien de km/h dépasse-t-il (ou non) la limite ?"]),
      corr: p(`1. ${f1(v + " × 3,6 = " + frFixed(vk, 1) + " km/h")} (m/s → km/h : on multiplie par 3,6).`) +
        p(`2. ${exces ? "Oui" : "Non"} : ${frFixed(vk, 1)} ${exces ? ">" : "⩽"} ${L}.`) +
        p(`3. ${frFixed(diff, 1)} km/h ${exces ? "au-dessus" : "en dessous"} de la limite.`) +
        astuce("Réflexe : 1 m/s vaut déjà 3,6 km/h. Une conversion qui donne un nombre plus petit = tu as divisé au lieu de multiplier.")
    };
  },
  function () {
    const s = pick([120, 150, 170, 200]), V0 = pick([200, 250, 300]); const Vw = pick([0.8, 1.0, 1.2, 1.5]);
    const mass = s * (Vw * 1000) / V0, C = s / (V0 / 1000);
    return {
      pills: ["2de"], title: "Le sirop de grenadine", ctx: "vie réelle : cuisine",
      enonce: p(`Une recette demande ${f1(s + " g")} de sucre pour ${f1(V0 + " mL")} d'eau. Tu veux préparer ${f1(fr(Vw) + " L")} de sirop.`) +
        ol(["Convertis " + fr(Vw) + " L en mL.", "Par un produit en croix, calcule la masse de sucre nécessaire.",
          "Calcule la concentration en masse C<sub>m</sub> = m/V en g/L."]),
      corr: p(`1. ${fr(Vw)} L = ${Vw * 1000} mL.`) +
        p(`2. ${f1(s + " g → " + V0 + " mL")} ; x → ${Vw * 1000} mL. Donc x = (${s} × ${Vw * 1000}) / ${V0} = <b>${frFixed(mass, 0)} g</b>.`) +
        p(`3. C<sub>m</sub> = ${s} / ${fr(V0 / 1000)} = <b>${frFixed(C, 0)} g/L</b> (invariant de la solution).`)
    };
  },
  function () {
    const choix = pick([
      ["v = d/Δt", "l'unité SI de la vitesse", "m/s (mètre par seconde)"],
      ["F = m·a", "le newton (N) en unités de base", "1 N = 1 kg·m·s⁻²"],
      ["E<sub>c</sub> = ½mv²", "le joule (J) en unités de base", "1 J = 1 kg·m²·s⁻²"],
      ["p = m·v", "l'unité de la quantité de mouvement", "kg·m·s⁻¹"]
    ]);
    return {
      pills: ["1ere", "tle"], title: "Analyse dimensionnelle express", ctx: "méthode prépa-friendly",
      enonce: p(`Sans rien connaître par cœur, retrouve ${choix[1]} à partir de la formule ${f1(choix[0])}.`),
      corr: p(`<b>${choix[2]}</b> — une formule dont les unités ne « tombent » pas est forcément fausse : c'est ton détecteur d'erreurs gratuit en contrôle.`)
    };
  }
];

/* ===================== TH2 — électricité ===================== */
PHYS_BANKS.th2 = [
  function () {
    const I1 = ri(30, 70) / 100, I2 = ri(60, 90) / 100, I3 = ri(3, 8) / 100, U = 230;
    const I = I1 + I2 + I3, P = U * I, marge = 16 - I, nb = Math.floor(marge / I2);
    return {
      pills: ["3e", "2de"], title: "La multiprise du salon", ctx: "vie réelle : maison",
      enonce: p(`Sur une multiprise (dérivation, U = ${U} V) : une TV (I₁ = ${fr(I1)} A), une console (I₂ = ${fr(I2)} A) et une lampe (I₃ = ${fr(I3)} A).`) +
        ol(["Quelle loi donne l'intensité totale ?", "Calcule l'intensité totale I.",
          "Calcule la puissance totale P = U × I.", "La multiprise supporte 16 A : combien de consoles en plus, en théorie ?"]),
      corr: p("1. La <b>loi des nœuds</b> : l'intensité principale est la somme des intensités dérivées.") +
        p(`2. I = ${fr(I1)} + ${fr(I2)} + ${fr(I3)} = <b>${frFixed(I, 2)} A</b>.`) +
        p(`3. P = ${U} × ${frFixed(I, 2)} = <b>${frFixed(P, 0)} W</b>.`) +
        p(`4. Marge ${frFixed(marge, 2)} A → ${frFixed(marge, 2)} / ${fr(I2)} = ${frFixed(marge / I2, 1)} → <b>${nb} consoles</b> (arrondi inférieur).`)
    };
  },
  function () {
    const R1 = pick([10, 12, 15, 20]), R2 = pick([15, 22, 25]), R3 = pick([25, 30, 33]), I = ri(15, 30) / 100;
    const U1 = R1 * I, U2 = R2 * I, U3 = R3 * I, Rtot = R1 + R2 + R3, UG = Rtot * I;
    return {
      pills: ["2de"], title: "La guirlande de Noël", ctx: "vie réelle : montage en série",
      enonce: p(`Trois résistances en série : R₁ = ${R1} Ω, R₂ = ${R2} Ω, R₃ = ${R3} Ω, parcourues par I = ${fr(I)} A.`) +
        ol(["Pourquoi I est-elle la même dans les trois ?", "Tension aux bornes de chaque résistance ?",
          "Tension U<sub>G</sub> du générateur (loi des mailles) ?", "Vérifie avec R<sub>tot</sub> puis U<sub>G</sub> = R<sub>tot</sub> × I."]),
      corr: p("1. En série, une seule boucle : le courant n'a qu'un chemin.") +
        p(`2. U₁ = ${frFixed(U1, 2)} V ; U₂ = ${frFixed(U2, 2)} V ; U₃ = ${frFixed(U3, 2)} V.`) +
        p(`3. U<sub>G</sub> = ${frFixed(U1, 2)} + ${frFixed(U2, 2)} + ${frFixed(U3, 2)} = <b>${frFixed(UG, 2)} V</b>.`) +
        p(`4. R<sub>tot</sub> = ${Rtot} Ω ; U<sub>G</sub> = ${Rtot} × ${fr(I)} = <b>${frFixed(UG, 2)} V</b> ✔ (modèle cohérent).`)
    };
  }
];

/* ===================== TH3 — forces & gravitation ===================== */
PHYS_BANKS.th3 = [
  function () {
    const m = pick([70, 75, 80, 90]); const gT = 9.8, gL = 1.6, gM = 3.7;
    return {
      pills: ["3e", "2de"], title: "L'astronaute fait sa valise", ctx: "vie réelle : espace",
      enonce: donnees(`g<sub>Terre</sub> = 9,8 N/kg · g<sub>Lune</sub> = 1,6 N/kg · g<sub>Mars</sub> = 3,7 N/kg`) +
        p(`Un astronaute a une masse m = ${f1(m + " kg")} avec sa combinaison.`) +
        ol(["Calcule son poids sur Terre, sur la Lune et sur Mars.", "Sa masse change-t-elle d'un astre à l'autre ?",
          "Dans l'ISS, g vaut encore 8,7 N/kg. Pourquoi les astronautes « flottent »-ils ?"]),
      corr: p(`1. P<sub>T</sub> = ${m} × 9,8 = <b>${frFixed(m * gT, 0)} N</b> ; P<sub>L</sub> = <b>${frFixed(m * gL, 0)} N</b> ; P<sub>M</sub> = <b>${frFixed(m * gM, 0)} N</b>.`) +
        p("2. Non : la masse est invariante (quantité de matière). Seul g change.") +
        p("3. Ils sont en <b>chute libre permanente</b> autour de la Terre : tout tombe ensemble, donc tout flotte relativement à la station. La gravité n'a pas disparu.") +
        astuce("« Apesanteur » ne veut pas dire « absence de gravité ».")
    };
  },
  function () {
    const G = 6.67e-11, mT = 5.97e24, mS = pick([1200, 2010, 3000]), RT = 6400, h = pick([20000, 36000, 600]);
    const d = (RT + h) * 1000; const F = G * mT * mS / (d * d); const Psurf = mS * 9.8;
    return {
      pills: ["2de"], title: "Le satellite", ctx: "vie réelle : météo & GPS",
      enonce: donnees(`m<sub>T</sub> = 5,97×10²⁴ kg · m<sub>S</sub> = ${mS} kg · R<sub>T</sub> = ${RT} km · h = ${h} km · G = 6,67×10⁻¹¹ N·m²·kg⁻²`) +
        ol(["Distance d entre le centre de la Terre et le satellite, en mètres.",
          "Force gravitationnelle exercée par la Terre sur le satellite.",
          "Est-elle égale à celle du satellite sur la Terre ?",
          "Compare-la au poids du satellite à la surface (P = m<sub>S</sub> × 9,8)."]),
      corr: p(`1. d = (${RT} + ${h}) km = ${frFixed(d / 1000, 0)} km = <b>${sci(d, 2)} m</b>.`) +
        p(`2. F = 6,67×10⁻¹¹ × (5,97×10²⁴ × ${mS}) / (${sci(d, 2)})² ≈ <b>${frFixed(F, 0)} N</b>.`) +
        p("3. Oui, exactement (3<sup>e</sup> loi de Newton) : mêmes valeurs, sens opposés.") +
        p(`4. P = ${mS} × 9,8 ≈ ${frFixed(Psurf, 0)} N, soit ${frFixed(Psurf / F, 1)} fois plus : l'attraction décroît en 1/d².`)
    };
  }
];

/* ===================== TH4 — mécanique ===================== */
PHYS_BANKS.th4 = [
  function () {
    const tmin = 1, tsec = ri(40, 58); const tn = 60 * tmin + tsec; const dist = 200;
    const tcourse = ri(28, 36);
    const vn = dist / tn, vnk = vn * 3.6, vc = dist / tcourse, vck = vc * 3.6;
    return {
      pills: ["3e", "2de"], title: "Nageur contre coureur", ctx: "vie réelle : sport",
      enonce: p(`Un nageur fait le 200 m en ${f1("1 min " + tsec + " s")}. Toi, tu cours un 200 m en ${f1(tcourse + " s")}.`) +
        ol(["Convertis 1 min " + tsec + " s en secondes.", "Vitesse moyenne du nageur en m/s puis km/h.",
          "Ta vitesse en km/h. Qui va le plus vite ?", "À sa vitesse, en combien de temps traverse-t-il 50 m ?"]),
      corr: p(`1. 60 + ${tsec} = ${tn} s.`) +
        p(`2. v = 200/${tn} ≈ ${frFixed(vn, 2)} m/s, soit ≈ ${frFixed(vnk, 1)} km/h.`) +
        p(`3. v = 200/${tcourse} ≈ ${frFixed(vck, 1)} km/h. ${vck > vnk ? "Tu cours plus vite" : "Le nageur va plus vite"} — l'eau freine énormément.`) +
        p(`4. t = 50/${frFixed(vn, 2)} ≈ ${frFixed(50 / vn, 1)} s.`)
    };
  },
  function () {
    const tau = 0.1; const A = ri(80, 110) / 10, B = 4.9; // y = A t - B t² (montée)
    const ys = [0, 1, 2, 3, 4].map(i => +(A * (i * tau) - B * (i * tau) ** 2).toFixed(2));
    const v1 = (ys[2] - ys[0]) / (2 * tau), v2 = (ys[3] - ys[1]) / (2 * tau), v3 = (ys[4] - ys[2]) / (2 * tau);
    return {
      pills: ["1ere"], title: "Le ballon lancé vers le haut", ctx: "vie réelle : pointage",
      enonce: p(`Positions verticales relevées toutes les τ = ${f1(tau + " s")} :`) +
        `<table class="data"><tr><th>Point</th><td>M₀</td><td>M₁</td><td>M₂</td><td>M₃</td><td>M₄</td></tr>` +
        `<tr><th>y (m)</th><td>${ys[0]}</td><td>${fr(ys[1])}</td><td>${fr(ys[2])}</td><td>${fr(ys[3])}</td><td>${fr(ys[4])}</td></tr></table>` +
        ol(["Calcule v₁ = M₀M₂/(2τ), puis v₂ et v₃.", "Le mouvement est-il uniforme, accéléré ou ralenti ?",
          "Quelle force explique la variation ? Dans quel sens pointe Δv⃗ ?"]),
      corr: p(`1. v₁ = ${fr(ys[2])}/${2 * tau} = ${frFixed(v1, 2)} m/s ; v₂ ≈ ${frFixed(v2, 2)} m/s ; v₃ ≈ ${frFixed(v3, 2)} m/s.`) +
        p(`2. La vitesse diminue → mouvement <b>ralenti</b> (décéléré).`) +
        p("3. Le <b>poids</b>. Δv⃗ pointe vers le bas, comme P⃗.")
    };
  },
  function () {
    const m = ri(380, 460) / 1000, tau = 0.2, g = 9.8;
    const ys = [0, 1, 2, 3, 4].map(i => +(-0.5 * g * (i * tau) ** 2).toFixed(2));
    const a = Math.abs(ys[2]), b = Math.abs(ys[3]), c = Math.abs(ys[4]);
    const v1 = a / (2 * tau), v2 = (b - Math.abs(ys[1])) / (2 * tau), v3 = (c - a) / (2 * tau);
    const acc = (v3 - v1) / (2 * tau);
    return {
      pills: ["tle"], title: "La chute du ballon (2e loi de Newton)", ctx: "approche bac",
      enonce: p(`Un ballon de masse m = ${f1(fr(m) + " kg")} est lâché (frottements négligés). Positions toutes les τ = ${f1(tau + " s")} :`) +
        `<table class="data"><tr><th>Point</th><td>M₀</td><td>M₁</td><td>M₂</td><td>M₃</td><td>M₄</td></tr>` +
        `<tr><th>y (m)</th><td>0</td><td>${fr(ys[1])}</td><td>${fr(ys[2])}</td><td>${fr(ys[3])}</td><td>${fr(ys[4])}</td></tr></table>` +
        ol(["Calcule v₁, v₂ et v₃ (point milieu, valeurs absolues).", "Calcule Δv = v₃ − v₁ puis Δv/(2τ).",
          "Compare à g = 9,8 m/s². Quelle loi retrouve-t-on ?"]),
      corr: p(`1. v₁ = ${fr(a)}/${2 * tau} = ${frFixed(v1, 2)} m/s ; v₂ ≈ ${frFixed(v2, 2)} m/s ; v₃ ≈ ${frFixed(v3, 2)} m/s.`) +
        p(`2. Δv = ${frFixed(v3 - v1, 2)} m/s ; Δv/(2τ) ≈ ${frFixed(acc, 1)} m/s².`) +
        p(`3. ≈ g ✔. On retrouve la 2<sup>e</sup> loi de Newton en chute libre : a = g, indépendant de la masse.`)
    };
  }
];

/* ===================== TH5 — énergie ===================== */
PHYS_BANKS.th5 = [
  function () {
    const m = pick([1000, 1200, 1400]); const v1 = 90, v2 = 130;
    const ms1 = v1 / 3.6, ms2 = v2 / 3.6; const Ec1 = 0.5 * m * ms1 ** 2, Ec2 = 0.5 * m * ms2 ** 2;
    return {
      pills: ["1ere"], title: "Pourquoi 130 et pas 90 ?", ctx: "vie réelle : sécurité routière",
      enonce: p(`Une voiture de masse m = ${f1(m + " kg")} roule à 90 km/h puis à 130 km/h.`) +
        ol(["Convertis les deux vitesses en m/s.", "Calcule E<sub>c</sub> dans chaque cas.",
          "Par quel facteur l'énergie est-elle multipliée ?", "Pourquoi la distance de freinage n'augmente-t-elle pas « proportionnellement » à la vitesse ?"]),
      corr: p(`1. 90/3,6 = 25 m/s ; 130/3,6 ≈ ${frFixed(ms2, 1)} m/s.`) +
        p(`2. E<sub>c</sub>(90) = ½×${m}×25² = ${frFixed(Ec1 / 1000, 0)} kJ ; E<sub>c</sub>(130) ≈ ${frFixed(Ec2 / 1000, 0)} kJ.`) +
        p(`3. Facteur ${frFixed(Ec2 / Ec1, 2)} ≈ (130/90)² : l'énergie suit le <b>carré</b> de la vitesse.`) +
        p("4. La distance de freinage est proportionnelle à E<sub>c</sub>, donc au carré de la vitesse.")
    };
  },
  function () {
    const m = pick([60, 70, 80]); const zA = pick([100, 120, 150]); const vB = pick([30, 35, 40]); const g = 9.8;
    const EmA = m * g * zA, EmB = 0.5 * m * vB ** 2, diss = EmA - EmB, pct = 100 * diss / EmA;
    return {
      pills: ["tle"], title: "Le skieur", ctx: "vie réelle : montagne",
      enonce: p(`Un skieur de masse m = ${f1(m + " kg")} part du repos à z<sub>A</sub> = ${zA} m et arrive en bas (z<sub>B</sub> = 0) à v<sub>B</sub> = ${vB} m/s. g = 9,8 N/kg.`) +
        ol(["Calcule E<sub>m</sub>(A).", "Calcule E<sub>m</sub>(B).", "L'énergie mécanique se conserve-t-elle ?",
          "Énergie dissipée par frottements, puis en % de l'énergie de départ."]),
      corr: p(`1. E<sub>m</sub>(A) = ${m}×9,8×${zA} = <b>${frFixed(EmA / 1000, 1)} kJ</b> (départ au repos).`) +
        p(`2. E<sub>m</sub>(B) = ½×${m}×${vB}² = <b>${frFixed(EmB / 1000, 1)} kJ</b>.`) +
        p(`3. Non : E<sub>m</sub>(B) < E<sub>m</sub>(A) → il y a des frottements.`) +
        p(`4. E<sub>diss</sub> = <b>${frFixed(diss / 1000, 1)} kJ</b>, soit ≈ <b>${frFixed(pct, 0)} %</b> partis en chaleur.`)
    };
  },
  function () {
    const m = pick([40, 50, 60]); const d = pick([6, 8, 10]); const F = pick([150, 200, 250]); const alpha = pick([30, 45, 60]);
    const W = F * d * Math.cos(alpha * Math.PI / 180);
    return {
      pills: ["tle"], title: "Le déménageur", ctx: "vie réelle : travail d'une force",
      enonce: p(`Une caisse de m = ${f1(m + " kg")} est tirée sur ${d},0 m horizontalement avec une force F = ${F} N inclinée de α = ${alpha}°.`) +
        ol(["Calcule W<sub>AB</sub>(F⃗).", "Calcule le travail du poids sur ce trajet horizontal. Pourquoi ?",
          "Le travail de F⃗ est-il moteur ou résistant ?"]),
      corr: p(`1. W = ${F} × ${d},0 × cos ${alpha}° = <b>${frFixed(W, 0)} J</b>.`) +
        p("2. W(P⃗) = 0 : le poids est perpendiculaire au déplacement (cos 90° = 0). Le poids ne travaille que si l'altitude change.") +
        p("3. Moteur : W > 0, la force aide le mouvement.")
    };
  }
];

/* ===================== TH6 — ondes ===================== */
PHYS_BANKS.th6 = [
  function () {
    const dt = ri(3, 9), v = 340; const d = v * dt; const dt2 = ri(2, dt - 1); const d2 = v * dt2;
    const rapp = d - d2, vit = rapp / 180;
    return {
      pills: ["2de"], title: "L'orage approche", ctx: "vie réelle : météo",
      enonce: p(`Tu vois un éclair puis tu entends le tonnerre ${f1(dt + ",0 s")} plus tard. v<sub>son</sub> = 340 m/s.`) +
        ol(["Pourquoi voit-on l'éclair avant le tonnerre ?", "Calcule la distance de l'orage.",
          `Trois minutes plus tard, le délai n'est que de ${dt2},0 s. L'orage se rapproche-t-il ? À quelle vitesse (km/h) ?`]),
      corr: p("1. La lumière (3×10⁸ m/s) arrive quasi instantanément ; le son (340 m/s) est ~1 million de fois plus lent.") +
        p(`2. d = 340 × ${dt} = <b>${frFixed(d, 0)} m</b> ≈ ${frFixed(d / 1000, 1)} km.`) +
        p(`3. Nouvelle distance : 340 × ${dt2} = ${frFixed(d2, 0)} m. Rapproché de ${frFixed(rapp, 0)} m en 180 s : v = ${frFixed(vit, 1)} m/s ≈ <b>${frFixed(vit * 3.6, 0)} km/h</b>.`)
    };
  },
  function () {
    const f = pick([440, 392, 523]); const vair = 340, veau = 1500; const T = 1 / f;
    const lair = vair / f, leau = veau / f; const dt = 2;
    return {
      pills: ["1ere"], title: "Le diapason", ctx: "vie réelle : musique",
      enonce: donnees(`v<sub>air</sub> = 340 m/s · v<sub>eau</sub> = 1500 m/s`) +
        p(`Un son a une fréquence f = ${f1(f + " Hz")}.`) +
        ol(["Calcule la période T.", "Calcule la longueur d'onde dans l'air.",
          "Le son passe dans l'eau : nouvelle longueur d'onde ? La fréquence change-t-elle ?",
          "Quelle distance parcourt-il dans l'air en 2,0 s ?"]),
      corr: p(`1. T = 1/${f} ≈ <b>${(T * 1000).toFixed(2).replace(".", ",")} ms</b>.`) +
        p(`2. λ = 340/${f} ≈ <b>${frFixed(lair, 2)} m</b>.`) +
        p(`3. λ' = 1500/${f} ≈ <b>${frFixed(leau, 1)} m</b>. La fréquence ne change pas (imposée par la source).`) +
        p(`4. d = 340 × 2,0 = <b>${frFixed(vair * dt, 0)} m</b>.`)
    };
  },
  function () {
    const vac = 5600, vair = 340, dkm = pick([5, 6.5, 8, 10]); const d = dkm * 1000;
    const t1 = d / vac, t2 = d / vair, dec = t2 - t1;
    return {
      pills: ["1ere"], title: "L'oreille sur le rail", ctx: "classique du western",
      enonce: donnees(`v<sub>acier</sub> = 5600 m/s · v<sub>air</sub> = 340 m/s · d = ${fr(dkm)} km`) +
        ol(["Calcule le retard de l'onde dans le rail.", "Calcule le retard de l'onde dans l'air.",
          "Quel est le décalage entre les deux sons ?", "Pourquoi le son va-t-il plus vite dans l'acier ?"]),
      corr: p(`1. τ₁ = ${frFixed(d, 0)}/5600 ≈ <b>${frFixed(t1, 2)} s</b> (km → m d'abord).`) +
        p(`2. τ₂ = ${frFixed(d, 0)}/340 ≈ <b>${frFixed(t2, 1)} s</b>.`) +
        p(`3. Δτ ≈ <b>${frFixed(dec, 1)} s</b> d'avance pour le rail.`) +
        p("4. Dans un solide, les atomes sont fortement liés : la perturbation se transmet de proche en proche bien mieux que dans un gaz.")
    };
  }
];

/* ===================== TH7 — atome, ions, isotopes ===================== */
PHYS_BANKS.th7 = [
  function () {
    const el = pick([["fer", "Fe", 26, 56], ["cuivre", "Cu", 29, 64], ["aluminium", "Al", 13, 27], ["sodium", "Na", 11, 23]]);
    const [nom, sym, Z, A] = el; const neutr = A - Z; const c2 = ri(2, 3);
    return {
      pills: ["3e", "2de"], title: `L'atome de ${nom}`, ctx: "vie réelle : matériaux",
      enonce: p(`L'atome de ${nom} est noté <sup>${A}</sup><sub>${Z}</sub>${sym}.`) +
        ol([`Donne le nombre de protons, neutrons et électrons de l'atome.`,
          `L'ion ${sym}<sup>${c2}+</sup> : combien d'électrons ?`,
          `Pourquoi un atome est-il neutre, et pas un ion ?`]),
      corr: p(`1. ${Z} protons ; ${A} − ${Z} = ${neutr} neutrons ; ${Z} électrons.`) +
        p(`2. ${Z} − ${c2} = <b>${Z - c2} électrons</b> (il a perdu ${c2} e⁻).`) +
        p("3. Dans l'atome, charges + (protons) et − (électrons) se compensent. L'ion a gagné ou perdu des électrons : le bilan n'est plus nul.") +
        astuce(`Piège : ${sym}<sup>${c2}+</sup> n'a pas « ${c2} électrons en plus », il en a perdu ${c2}.`)
    };
  },
  function () {
    const Z = 78; const ns = [116, 117, 118, 120]; const pc = [33, 34, 25, 8]; const N = pick([2e22, 3e22, 5e22]);
    const idx = ri(0, 3); const part = N * pc[idx] / 100;
    return {
      pills: ["2de"], title: "Le platine de la bague", ctx: "vie réelle : bijouterie",
      enonce: p(`Le platine (Z = ${Z}) contient : ${pc[0]} % d'atomes à ${ns[0]} neutrons, ${pc[1]} % à ${ns[1]}, ${pc[2]} % à ${ns[2]} et ${pc[3]} % à ${ns[3]}.`) +
        ol(["Combien d'électrons par atome ?", "Nombre de masse A de chaque isotope ?",
          "Ont-ils les mêmes propriétés chimiques ?",
          `Sur ${sci(N, 0)} atomes, combien ont ${ns[idx]} neutrons ?`]),
      corr: p(`1. ${Z} électrons (atomes neutres).`) +
        p(`2. A = ${Z} + neutrons : ${ns.map(n => `${Z + n}`).join(", ")}.`) +
        p("3. Oui : les propriétés chimiques dépendent des électrons, identiques pour tous (78).") +
        p(`4. ${sci(N, 0)} × ${pc[idx]}/100 = <b>${sci(part, 1)} atomes</b>.`)
    };
  }
];

/* ===================== TH8 — mole, concentration, dilution ===================== */
PHYS_BANKS.th8 = [
  function () {
    const Cm = pick([100, 106, 110, 90]); const Vcan = pick([250, 330]); const M = 180;
    const m = Cm * Vcan / 1000, n = m / M, Nm = n * 6.02e23, C = Cm / M;
    return {
      pills: ["2de"], title: "Sucre et soda", ctx: "vie réelle : nutrition",
      enonce: donnees(`M(glucose C₆H₁₂O₆) = 180 g/mol · N<sub>A</sub> = 6,02×10²³ mol⁻¹ · canette = ${Vcan} mL · étiquette : ${Cm} g/L de sucre`) +
        ol(["Masse de sucre dans une canette ? (≈ morceaux de 6 g ?)",
          "Quantité de matière n correspondante, puis nombre de molécules.",
          "Concentration molaire C du soda en glucose."]),
      corr: p(`1. m = ${Cm} × ${fr(Vcan / 1000)} = <b>${frFixed(m, 0)} g</b> ≈ ${Math.round(m / 6)} morceaux.`) +
        p(`2. n = ${frFixed(m, 0)}/180 ≈ ${frFixed(n, 2)} mol ; N ≈ ${sci(Nm, 1)} molécules.`) +
        p(`3. C = ${Cm}/180 ≈ <b>${frFixed(C, 2)} mol/L</b>.`)
    };
  },
  function () {
    const M = 58.5; const m = pick([5.85, 11.7, 2.925]); const V = pick([0.25, 0.5, 1]);
    const n = m / M, C = n / V; const Fdil = pick([2, 4, 5, 10]);
    return {
      pills: ["1ere"], title: "Le sérum physiologique maison", ctx: "vie réelle : pharmacie",
      enonce: donnees(`M(NaCl) = 58,5 g/mol · NaCl(s) → Na⁺(aq) + Cl⁻(aq)`) +
        p(`On dissout m = ${f1(fr(m) + " g")} de sel pour obtenir V = ${f1(fr(V * 1000) + " mL")} de solution.`) +
        ol(["Calcule n(NaCl) dissous.", "Calcule la concentration apportée C.",
          "Déduis-en [Na⁺] et [Cl⁻].", `On dilue ${Fdil} fois : nouvelle concentration ?`]),
      corr: p(`1. n = ${fr(m)}/58,5 = <b>${frFixed(n, 3)} mol</b>.`) +
        p(`2. C = ${frFixed(n, 3)}/${fr(V)} = <b>${frFixed(C, 3)} mol/L</b>.`) +
        p(`3. 1 Na⁺ et 1 Cl⁻ par NaCl : [Na⁺] = [Cl⁻] = ${frFixed(C, 3)} mol/L.`) +
        p(`4. Facteur ${Fdil} → C' = ${frFixed(C, 3)}/${Fdil} = <b>${frFixed(C / Fdil, 4)} mol/L</b>.`)
    };
  }
];

/* ===================== TH9 — réactions chimiques ===================== */
PHYS_BANKS.th9 = [
  function () {
    const eqs = [
      ["Fe + O₂ → Fe₂O₃", "4 Fe + 3 O₂ → 2 Fe₂O₃"],
      ["C₃H₈ + O₂ → CO₂ + H₂O", "C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O"],
      ["Al + HCl → AlCl₃ + H₂", "2 Al + 6 HCl → 2 AlCl₃ + 3 H₂"],
      ["Na + H₂O → NaOH + H₂", "2 Na + 2 H₂O → 2 NaOH + H₂"],
      ["C₂H₆ + O₂ → CO₂ + H₂O", "2 C₂H₆ + 7 O₂ → 4 CO₂ + 6 H₂O"],
      ["CH₄ + O₂ → CO₂ + H₂O", "CH₄ + 2 O₂ → CO₂ + 2 H₂O"]
    ];
    const chosen = shuffle(eqs).slice(0, 4);
    return {
      pills: ["3e", "2de"], title: "Entraînement d'équilibrage", ctx: "gammes du chimiste",
      enonce: p("Équilibre (en comptant les atomes à chaque fois) :") +
        ol(chosen.map(e => `<i>${e[0]}</i>`)),
      corr: chosen.map(e => p(`${e[1]}`)).join("") +
        astuce("Toujours finir par un comptage écrit de vérification (C : 3=3, H : 8=8, O : 10=10 ✔).")
    };
  },
  function () {
    const a = pick([0.2, 0.3, 0.4]), b = pick([0.5, 0.6, 0.7]); const Vm = 24;
    const x = Math.min(a, b / 2); const limit = a <= b / 2 ? "CH₄" : "O₂";
    const Vco2 = x * Vm;
    return {
      pills: ["1ere"], title: "La gazinière", ctx: "vie réelle : combustion du méthane",
      enonce: p(`Combustion : CH₄ + 2 O₂ → CO₂ + 2 H₂O. On a n₀(CH₄) = ${f1(fr(a) + " mol")} et n₀(O₂) = ${f1(fr(b) + " mol")}. V<sub>m</sub> = 24,0 L/mol.`) +
        ol(["Dresse le tableau d'avancement.", "Détermine x<sub>max</sub> et le réactif limitant.",
          "Quantités finales ?", "Volume de CO₂ produit ?"]),
      corr: p(`2. CH₄ s'annule pour x = ${fr(a)} ; O₂ pour x = ${fr(b)}/2 = ${fr(b / 2)}. x<sub>max</sub> = <b>${fr(x)} mol</b>, <b>${limit} limitant</b>.`) +
        p(`3. Restes : CH₄ = ${fr(+(a - x).toFixed(3))} mol, O₂ = ${fr(+(b - 2 * x).toFixed(3))} mol ; CO₂ = ${fr(x)} mol, H₂O = ${fr(2 * x)} mol.`) +
        p(`4. V = ${fr(x)} × 24,0 = <b>${frFixed(Vco2, 1)} L</b> de CO₂.`)
    };
  },
  function () {
    const mi = pick([4, 5, 6]); const mr = +(mi - pick([1.5, 1.7, 2])).toFixed(1); const Vo2 = pick([0.5, 0.4, 0.6]);
    const masseO2 = +(Vo2 * 1.3).toFixed(2); const reacFe = +(mi - mr).toFixed(1); const oxide = +(reacFe + masseO2).toFixed(2);
    return {
      pills: ["3e"], title: "Lavoisier au barbecue", ctx: "conservation de la masse",
      enonce: p(`On brûle ${f1(fr(mi) + ",0 g")} de fer dans ${f1(fr(Vo2) + " L")} de dioxygène. Il reste ${f1(fr(mr) + " g")} de fer et tout le O₂ a réagi (1 L de O₂ pèse 1,3 g).`) +
        ol(["Masse de fer ayant réagi ?", "Masse de dioxygène ayant réagi ?",
          "Masse d'oxyde de fer formé ? Quel principe utilises-tu ?"]),
      corr: p(`1. ${fr(mi)} − ${fr(mr)} = <b>${fr(reacFe)} g</b> de fer.`) +
        p(`2. ${fr(Vo2)} × 1,3 = <b>${fr(masseO2)} g</b> de O₂.`) +
        p(`3. Conservation de la masse (Lavoisier) : m(oxyde) = ${fr(reacFe)} + ${fr(masseO2)} = <b>${fr(oxide)} g</b>.`)
    };
  }
];

/* ===================== TH10 — oxydoréduction ===================== */
PHYS_BANKS.th10 = [
  function () {
    const couples = [
      ["Cu²⁺/Cu", "Cu²⁺ + 2 e⁻ → Cu"],
      ["Zn²⁺/Zn", "Zn²⁺ + 2 e⁻ → Zn"],
      ["Fe³⁺/Fe²⁺", "Fe³⁺ + e⁻ → Fe²⁺"],
      ["Ag⁺/Ag", "Ag⁺ + e⁻ → Ag"],
      ["Al³⁺/Al", "Al³⁺ + 3 e⁻ → Al"],
      ["MnO₄⁻/Mn²⁺", "MnO₄⁻ + 8 H⁺ + 5 e⁻ → Mn²⁺ + 4 H₂O"]
    ];
    const chosen = shuffle(couples).slice(0, 4);
    return {
      pills: ["1ere"], title: "Gammes de demi-équations", ctx: "automatisme",
      enonce: p("Écris les demi-équations des couples :") + ol(chosen.map(c => c[0])),
      corr: chosen.map(c => p(c[1])).join("")
    };
  },
  function () {
    const nZn = pick([0.10, 0.15, 0.20]), nCu = pick([0.08, 0.10, 0.12]);
    const limit = nZn <= nCu ? "Zn" : "Cu²⁺";
    return {
      pills: ["1ere", "tle"], title: "La pile qui meurt", ctx: "principe de la pile Daniell",
      enonce: p(`Lame de zinc dans une solution de Cu²⁺ (bleue). Couples : Cu²⁺/Cu et Zn²⁺/Zn. La solution se décolore, un dépôt rouge apparaît.`) +
        ol(["Identifie l'oxydant et le réducteur.", "Demi-équations puis équation bilan.",
          `Avec n(Zn) = ${fr(nZn)} mol et n(Cu²⁺) = ${fr(nCu)} mol : réactif limitant ?`,
          "Relie les observations à l'équation."]),
      corr: p("1. Oxydant : Cu²⁺ (il capte) ; réducteur : Zn (il cède).") +
        p("2. Zn → Zn²⁺ + 2 e⁻ et Cu²⁺ + 2 e⁻ → Cu → bilan : <b>Zn + Cu²⁺ → Zn²⁺ + Cu</b>.") +
        p(`3. Coefficients 1:1 → on compare : ${Math.min(nZn, nCu) === nZn ? fr(nZn) + " < " + fr(nCu) : fr(nCu) + " < " + fr(nZn)}, <b>${limit} limitant</b>.`) +
        p("4. Cu²⁺ (bleu) disparaît → décoloration ; Cu métallique (rouge) se dépose sur la lame.")
    };
  }
];

/* ===================== TH11 — acides & bases ===================== */
PHYS_BANKS.th11 = [
  function () {
    const ph = pick([2, 3, 2.5]);
    return {
      pills: ["3e"], title: "Le détartrage de la bouilloire", ctx: "vie réelle : entretien",
      enonce: p(`On verse du vinaigre (acide, pH ≈ ${fr(ph)}) dans la bouilloire. Le calcaire disparaît avec effervescence.`) +
        ol(["Le vinaigre est-il acide, neutre ou basique ?", "On le dilue avec de l'eau : le pH augmente ou diminue ?",
          "L'effervescence révèle un gaz qui trouble l'eau de chaux. Lequel ?", "Pourquoi rince-t-on abondamment après ?"]),
      corr: p(`1. Acide : pH = ${fr(ph)} < 7.`) +
        p("2. Il augmente (se rapproche de 7) : la dilution rend la solution moins acide.") +
        p("3. Le dioxyde de carbone CO₂ (test à l'eau de chaux qui se trouble).") +
        p("4. Pour éliminer toute trace d'acide avant de refaire chauffer de l'eau à boire.")
    };
  },
  function () {
    const ph1 = pick([2.5, 3, 2.8]); const h2 = pick([2e-6, 5e-6, 3e-6]); const ph3 = pick([4.5, 5]);
    const conc1 = Math.pow(10, -ph1); const ph2 = -Math.log10(h2); const dpH = ph3 - ph1;
    return {
      pills: ["tle"], title: "pH et logarithme", ctx: "automatisme Tle",
      enonce: ol([`Un soda a pH = ${fr(ph1)}. Calcule [H₃O⁺].`,
        `Une eau a [H₃O⁺] = ${sci(h2, 0)} mol/L. Calcule son pH.`,
        `De combien faut-il diviser [H₃O⁺] du soda pour atteindre pH = ${fr(ph3)} ?`,
        "On dilue 10 fois le soda (acide fort). Nouveau pH ?"]),
      corr: p(`1. [H₃O⁺] = 10<sup>−${fr(ph1)}</sup> ≈ <b>${sci(conc1, 1)} mol/L</b>.`) +
        p(`2. pH = −log(${sci(h2, 0)}) ≈ <b>${frFixed(ph2, 1)}</b>.`) +
        p(`3. ΔpH = ${frFixed(dpH, 1)} → diviser par 10<sup>${frFixed(dpH, 1)}</sup> ≈ <b>${frFixed(Math.pow(10, dpH), 0)}</b>.`) +
        p(`4. ×10 de dilution → pH +1, donc pH ≈ <b>${fr(ph1 + 1)}</b>.`)
    };
  }
];

/* ===================== TH12 — dosages ===================== */
PHYS_BANKS.th12 = [
  function () {
    const k = pick([2000, 2200, 2500]); const Cs = [1, 2, 3, 4, 5]; const Ax = pick([0.45, 0.55, 0.6]);
    const As = Cs.map(c => +(k * c * 1e-4).toFixed(2)); const Cx = Ax / k;
    return {
      pills: ["1ere"], title: "Le permanganate violet", ctx: "TP type bac : spectrophotométrie",
      enonce: p("Absorbances de solutions étalons de KMnO₄ :") +
        `<table class="data"><tr><th>C (10⁻⁴ mol/L)</th>${Cs.map(c => `<td>${fr(c)},0</td>`).join("")}</tr>` +
        `<tr><th>A</th>${As.map(a => `<td>${fr(a)}</td>`).join("")}</tr></table>` +
        ol(["Trace A = f(C). Que constates-tu ?", "Détermine le coefficient k (avec unité).",
          `Une solution inconnue a A<sub>x</sub> = ${fr(Ax)}. Sa concentration ?`, "Pourquoi ne dose-t-on que des solutions diluées ?"]),
      corr: p("1. Points alignés sur une droite passant par l'origine : loi de Beer-Lambert vérifiée.") +
        p(`2. k = A/C = ${fr(As[0])}/(1,0×10⁻⁴) = <b>${sci(k, 1)} L/mol</b>.`) +
        p(`3. C<sub>x</sub> = ${fr(Ax)}/${k} = <b>${sci(Cx, 1)} mol/L</b>.`) +
        p("4. Au-delà, la relation n'est plus linéaire (saturation) : la loi ne vaut que pour les faibles concentrations.")
    };
  },
  function () {
    const VA = pick([20, 10, 25]); const CB = pick([0.05, 0.1]); const VE = pick([16, 12, 18]);
    const CA = CB * VE / VA; const VBpre = pick([10, 8, 6]);
    const nH = +(CA * VA / 1000).toFixed(5); const nOH = +(CB * VBpre / 1000).toFixed(5);
    return {
      pills: ["tle"], title: "Contrôle qualité du déboucheur", ctx: "vie réelle : titrage acide-base",
      enonce: p(`On titre V<sub>A</sub> = ${VA},0 mL d'acide chlorhydrique (C<sub>A</sub> inconnue) par de la soude C<sub>B</sub> = ${fr(CB)} mol/L. Réaction : H⁺ + HO⁻ → H₂O. Équivalence : V<sub>E</sub> = ${VE},0 mL.`) +
        ol(["Relation à l'équivalence et justification.", "Calcule C<sub>A</sub>.",
          `Avant l'équivalence (V<sub>B</sub> = ${VBpre},0 mL versés), quantités restantes de H⁺ et HO⁻ ?`]),
      corr: p("1. À l'équivalence, mélange stœchiométrique (1:1) : C<sub>A</sub>V<sub>A</sub> = C<sub>B</sub>V<sub>E</sub>.") +
        p(`2. C<sub>A</sub> = (${fr(CB)} × ${VE})/${VA} = <b>${frFixed(CA, 3)} mol/L</b>.`) +
        p(`3. n(H⁺)₀ = ${sci(nH, 1)} mol ; n(HO⁻) versé = ${sci(nOH, 1)} mol (limitant) → reste n(H⁺) = ${sci(nH - nOH, 1)} mol, n(HO⁻) = 0.`) +
        astuce("Avant l'équivalence, le titrant (HO⁻) est toujours limitant : dévoré dès qu'il tombe dans le bécher.")
    };
  }
];

/* montage */
mountBanks({ skin: "phys", banks: PHYS_BANKS });
