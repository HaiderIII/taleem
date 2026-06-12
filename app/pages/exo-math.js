/* ============================================================
   Banques d'exercices MATHS (6e -> Terminale), regenerables.
   Chaque generatrice renvoie { tag, enonce, corr } (HTML).
   Reponses calculees exactement. S'appuie sur exo-engine.js.
   ============================================================ */
"use strict";

/* ----- helpers locaux d'ecriture ----- */
function polyStr(pairs, v) { // pairs: [[coef,power],...] degre decroissant
  v = v || "x";
  let out = "", first = true;
  for (const [c, p] of pairs) {
    if (c === 0) continue;
    const a = Math.abs(c);
    const coefStr = (a === 1 && p !== 0) ? "" : String(a);
    const varStr = p === 0 ? "" : (p === 1 ? v : `${v}<sup>${p}</sup>`);
    const body = coefStr + varStr;
    if (first) { out += (c < 0 ? "−" : "") + body; first = false; }
    else { out += " " + (c < 0 ? "−" : "+") + " " + body; }
  }
  return out === "" ? "0" : out;
}
function lin(a, b, v) { return polyStr([[a, 1], [b, 0]], v); }     // ax+b
function quad(a, b, c, v) { return polyStr([[a, 2], [b, 1], [c, 0]], v); }
function xMinus(r) { return r < 0 ? `x + ${-r}` : `x − ${r}`; }    // facteur (x − r) signe correct
function coefX(m, v) { v = v || "x"; return m === 1 ? v : m === -1 ? "−" + v : `${m}${v}`; }
function signedFrac(f) { f = Frac.of(f); return (f.n < 0 ? "− " : "+ ") + fracView(f.n < 0 ? f.neg() : f); }
function powView(p, ea, q, eb) {
  const num = Math.pow(p, Math.max(ea, 0)) * Math.pow(q, Math.max(eb, 0));
  const den = Math.pow(p, Math.max(-ea, 0)) * Math.pow(q, Math.max(-eb, 0));
  return fracView(new Frac(num, den));
}

const MATH_BANKS = {};

/* ===================== T01 — priorites & calcul mental ===================== */
MATH_BANKS.t01 = [
  function () {
    const b = ri(2, 9), c = ri(2, 9), a = ri(1, 9), d = ri(1, 9);
    const e = ri(2, 9), f = ri(2, 7), g = ri(1, 6), h = ri(g + 1, 9); // g-h <0
    const k = ri(2, 6), j = k * ri(2, 6), i = ri(10, 20), m = ri(2, 6);
    const A = a - b * c + d, B = e - f * (g - h), C = i - j / k + m * m;
    return {
      tag: "3e",
      enonce: `Calculer : A = ${a} − ${b} × ${c} + ${d} ; B = ${e} − ${f} × (${g} − ${h}) ; C = ${i} − ${j} ÷ ${k} + ${m}².`,
      corr: `A = ${a} − ${b * c} + ${d} = <b>${A}</b> (la multiplication d'abord). ` +
        `B = ${e} − ${f} × (${g - h}) = ${e} ${withSign(-f * (g - h))} = <b>${B}</b>. ` +
        `C = ${i} − ${j / k} + ${m * m} = <b>${C}</b>.`
    };
  },
  function () {
    const q = pick([12, 16, 14, 24, 18]), p = pick([25, 15, 35, 45]);
    const r = ri(11, 19), s = ri(21, 49), t = ri(3, 9);
    return {
      tag: "6e–5e",
      enonce: `Calcul mental rapide (1 ligne max chacun) : ${p} × ${q} ; 99 × ${r} ; 5 × ${s} × 2 ; 1001 × ${t}.`,
      corr: `${p} × ${q} = <b>${p * q}</b> ; 99 × ${r} = ${100 * r} − ${r} = <b>${99 * r}</b> ; ` +
        `5 × 2 = 10 donc <b>${10 * s}</b> ; 1001 × ${t} = ${1000 * t} + ${t} = <b>${1001 * t}</b>.`
    };
  },
  function () {
    const b = ri(2, 6), a = b * ri(2, 6), d = ri(2, 6), c = d * ri(2, 6);
    const Y = 2 * ri(1000, 1013) + 1; // impair
    return {
      tag: "3e",
      enonce: `Calculer D = ${fracHTML("−" + a, "−" + b)} + ${fracHTML("−" + c, d)} puis E = (−1)<sup>${Y}</sup> + (−1)<sup>${Y + 1}</sup>.`,
      corr: `D = ${a / b} + (−${c / d}) = <b>${a / b - c / d}</b>. ` +
        `E = −1 + 1 = <b>0</b> (exposant impair → −1, pair → +1).`
    };
  }
];

/* ===================== T02 — nombres relatifs ===================== */
MATH_BANKS.t02 = [
  function () {
    const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9), d = ri(2, 9);
    const e = ri(2, 4), f = ri(2, 5);
    const A = a * b - c * d, B = -(e ** 3) - f * f;
    return {
      tag: "4e",
      enonce: `Calculer : A = −${a} × (−${b}) + (−${c}) × ${d} ; B = (−${e})³ − (−${f})².`,
      corr: `A = ${a * b} − ${c * d} = <b>${A}</b>. ` +
        `B = −${e ** 3} − ${f * f} = <b>${B}</b> (attention : (−${f})² = +${f * f}, et on le soustrait).`
    };
  },
  function () {
    const k = ri(4, 6); // nombre de facteurs negatifs
    const negs = [], all = [];
    for (let i = 0; i < k; i++) { const v = ri(2, 9); negs.push("(−" + v + ")"); all.push("(−" + v + ")"); }
    const posCount = ri(1, 2);
    for (let i = 0; i < posCount; i++) all.splice(ri(0, all.length), 0, String(ri(2, 9)));
    const odd = k % 2 === 1;
    return {
      tag: "4e",
      enonce: `Donner le signe sans calculer : ${all.join(" × ")}.`,
      corr: `${k} facteurs négatifs → nombre <b>${odd ? "impair" : "pair"}</b> de « − » → résultat <b>${odd ? "négatif" : "positif"}</b> (les facteurs positifs ne changent pas le signe).`
    };
  },
  function () {
    const xs = [ri(3, 9), -ri(8, 15), ri(3, 9), -ri(4, 9), ri(2, 8)];
    const expr = xs.map((v, i) => i === 0 ? String(v) : (v < 0 ? "− " + (-v) : "+ " + v)).join(" ");
    const pos = xs.filter(v => v > 0).reduce((s, v) => s + v, 0);
    const neg = -xs.filter(v => v < 0).reduce((s, v) => s + v, 0);
    return {
      tag: "5e",
      enonce: `Calculer C = ${expr} en regroupant astucieusement.`,
      corr: `Positifs : ${pos}. Négatifs : ${neg}. C = ${pos} − ${neg} = <b>${pos - neg}</b>.`
    };
  }
];

/* ===================== T03 — fractions ===================== */
MATH_BANKS.t03 = [
  function () {
    const f1 = new Frac(ri(1, 5), ri(2, 6)), f2 = new Frac(ri(1, 5), ri(2, 6)), f3 = new Frac(1, ri(2, 8));
    const A = f1.add(f2).sub(f3);
    const g = ri(2, 4), b = new Frac(g, ri(3, 7)), c = new Frac(ri(3, 9), g * ri(1, 3) + g);
    const B = b.mul(c);
    const d1 = new Frac(ri(1, 5), ri(2, 6)), d2 = new Frac(ri(2, 7), ri(2, 6));
    const C = d1.div(d2);
    return {
      tag: "4e",
      enonce: `Calculer et simplifier : A = ${fracHTML(f1.n, f1.d)} + ${fracHTML(f2.n, f2.d)} − ${fracHTML(f3.n, f3.d)} ; ` +
        `B = ${fracHTML(b.n, b.d)} × ${fracHTML(c.n, c.d)} ; C = ${fracHTML(d1.n, d1.d)} ÷ ${fracHTML(d2.n, d2.d)}.`,
      corr: `A = <b>${fracView(A)}</b>. B = <b>${fracView(B)}</b> (simplifier avant de multiplier). ` +
        `C = ${fracHTML(d1.n, d1.d)} × ${fracHTML(d2.d, d2.n)} = <b>${fracView(C)}</b> (multiplier par l'inverse).`
    };
  },
  function () {
    const a = new Frac(1, 2), b = new Frac(2, 3), c = new Frac(3, 4), d = new Frac(1, 6);
    // randomise legerement les denominateurs
    const f1 = new Frac(ri(1, 3), 2), f2 = new Frac(ri(1, 3), 3), f3 = new Frac(ri(1, 3), 4), f4 = new Frac(1, ri(5, 8));
    const haut = f1.sub(f2), bas = f3.add(f4), E = haut.div(bas);
    return {
      tag: "3e",
      enonce: `Fraction étagée : calculer E = ${fracHTML(`${f1.n}/${f1.d} − ${f2.n}/${f2.d}`, `${f3.n}/${f3.d} + ${f4.n}/${f4.d}`)}.`,
      corr: `Haut = ${fracView(haut)}. Bas = ${fracView(bas)}. ` +
        `E = (${fracView(haut)}) × (inverse du bas) = <b>${fracView(E)}</b>.`
    };
  },
  function () {
    const p = ri(2, 5), q = ri(2, 4), r = ri(1, 5), s = ri(2, 6);
    // B = (p x)/(q x − r) − s = ((p − s q)x + s r)/(q x − r)
    const num = lin(p - s * q, s * r);
    const a = ri(2, 5), b = ri(1, 3), c = ri(2, 8), d = ri(2, 5), e = ri(2, 6);
    // C = a/(b x + c) − d/(x − e) = ((a − d b)x + (−a e − d c))/((b x + c)(x − e))
    const cnum = lin(a - d * b, -a * e - d * c);
    return {
      tag: "1ère",
      enonce: `Écrire sous forme d'une seule fraction : B = ${fracHTML(p + "x", lin(q, -r))} − ${s} ` +
        `puis C = ${fracHTML(a, lin(b, c))} − ${fracHTML(d, lin(1, -e))}.`,
      corr: `B = ${fracHTML(`${p}x − ${s}(${lin(q, -r)})`, lin(q, -r))} = <b>${fracHTML(num, lin(q, -r))}</b>. ` +
        `C : dénominateur commun (${lin(b, c)})(${lin(1, -e)}) → <b>${fracHTML(cnum, "(" + lin(b, c) + ")(" + lin(1, -e) + ")")}</b>.`
    };
  }
];

/* ===================== T04 — puissances ===================== */
MATH_BANKS.t04 = [
  function () {
    const p = pick([2, 3]), q = pick([5, 7]);
    const a = ri(-6, -2), b = ri(4, 6), c = ri(2, 3), d = ri(-6, -3);
    const ea = a - d, eb = b - 2 * c; // A = p^(a-d) q^(b-2c)
    // C en base 2
    const x = ri(1, 4), y = ri(1, 3), z = ri(1, 3); const ez = x + 2 * y - 3 * z;
    return {
      tag: "2de",
      enonce: `Simplifier : A = ${fracHTML(`${p}<sup>${a}</sup> × ${q}<sup>${b}</sup>`, `(${q}²)<sup>${c}</sup> × ${p}<sup>${d}</sup>`)} ; ` +
        `C = ${fracHTML(`2<sup>${x}</sup> × 4<sup>${y}</sup>`, `8<sup>${z}</sup>`)}.`,
      corr: `A = ${p}<sup>${a}−(${d})</sup> × ${q}<sup>${b}−${2 * c}</sup> = ${p}<sup>${ea}</sup> × ${q}<sup>${eb}</sup> = <b>${powView(p, ea, q, eb)}</b>. ` +
        `C = 2<sup>${x}</sup> × 2<sup>${2 * y}</sup> / 2<sup>${3 * z}</sup> = 2<sup>${ez}</sup> = <b>${ez >= 0 ? 2 ** ez : fracView(new Frac(1, 2 ** -ez))}</b>.`
    };
  },
  function () {
    const base = pick([2, 3, 5]); const al = pick([-2, -1, 2, 3]), be = pick([1, 2, -1]);
    // A = al*base^(n+1) + be*base^n = base^n (al*base + be)
    const a2 = pick([2, 3]); // B = (n+1) a2^(n+1) − n a2^n = a2^n((a2)(n+1) − n)
    return {
      tag: "2de–1ère",
      enonce: `Factoriser : A = ${minus(al)} × ${base}<sup>n+1</sup> ${withSign(be)} × ${base}<sup>n</sup> ; ` +
        `B = (n+1) × ${a2}<sup>n+1</sup> − n × ${a2}<sup>n</sup>.`,
      corr: `A = ${base}<sup>n</sup>(${minus(al)}×${base} ${withSign(be)}) = <b>${minus(al * base + be)} × ${base}<sup>n</sup></b>. ` +
        `B = ${a2}<sup>n</sup>(${a2}(n+1) − n) = <b>${a2}<sup>n</sup>(${coefX(a2 - 1, "n")} + ${a2})</b>.`
    };
  },
  function () {
    const b = pick([2, 3, 4]); const k = ri(20, 30);
    // (b^k − b^(k+2))/b^(k+1) = (1 − b²)/b
    const num = 1 - b * b;
    return {
      tag: "2de",
      enonce: `Démontrer que pour tout entier n : ${b}<sup>n</sup> + ${b}<sup>n</sup> = 2 × ${b}<sup>n</sup>. ` +
        `Calculer B = ${fracHTML(`${b}<sup>${k}</sup> − ${b}<sup>${k + 2}</sup>`, `${b}<sup>${k + 1}</sup>`)}.`,
      corr: `${b}<sup>n</sup> + ${b}<sup>n</sup> = 2×${b}<sup>n</sup>. ` +
        `B : factoriser le haut par ${b}<sup>${k}</sup> → ${b}<sup>${k}</sup>(1 − ${b * b})/${b}<sup>${k + 1}</sup> = ${num}/${b} = <b>${fracView(new Frac(num, b))}</b>.`
    };
  }
];

/* ===================== T05 — racines carrees ===================== */
MATH_BANKS.t05 = [
  function () {
    const sq = pick([4, 9, 16, 25]); const b0 = pick([2, 3, 5, 6, 7]); const N = sq * b0;
    const r = simplRoot(N);
    const trip = pick([[6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]);
    const p = trip[0], q = trip[1], hyp = trip[2];
    const base = pick([3, 5, 2, 7]); const m = ri(2, 5), k = ri(2, 5);
    const N1 = base * (ri(2, 4) ** 2), N2 = base * (ri(2, 4) ** 2);
    const r1 = simplRoot(N1), r2 = simplRoot(N2);
    const coef = m * r1.a - k * r2.a;
    return {
      tag: "3e–2de",
      enonce: `Écrire sous la forme a√b (b minimal) : A = √${N} ; B = √(${p * p}+${q * q}) ; C = ${m}√${N1} − ${k}√${N2}.`,
      corr: `A = √(${r.a * r.a}×${r.b}) = <b>${rootHTML(r.a, r.b)}</b>. ` +
        `B = √${p * p + q * q} = <b>${hyp}</b> (on additionne AVANT la racine). ` +
        `C = ${m * r1.a}√${r1.b} − ${k * r2.a}√${r2.b} = <b>${rootHTML(Math.abs(coef), r1.b)}${coef < 0 ? " (négatif)" : ""}</b>.`
    };
  },
  function () {
    const a = ri(2, 4), r1 = pick([2, 3, 5]); let r2b = pick([2, 3, 5, 7]); if (r2b === r1) r2b = pick([2, 3, 5, 7].filter(v => v !== r1));
    const b = 1;
    const A = a * a * r1 + b * b * r2b, cross = 2 * a * b, rr = r1 * r2b;
    return {
      tag: "2de",
      enonce: `Développer E = (${a}√${r1} + √${r2b})².`,
      corr: `(a+b)² : E = ${a * a}×${r1} + 2×${a}√${r1}×√${r2b} + ${r2b} = <b>${A} + ${cross}√${rr}</b>.`
    };
  },
  function () {
    const m = pick([7, 5, 3, 11, 13]), k = ri(2, 3), c = pick([2, 3]);
    // H = c/(√m − k) -> c(√m + k)/(m − k²)
    const den1 = m - k * k;
    // I = (1+√5)/(3−√5) -> (1+√r)(3+√r)/(9−r) ... generalise: (1+√r)/(p−√r)
    const r = pick([5, 3, 2]), p = pick([3, 4]);
    const denI = p * p - r;
    const numI = `(1+√${r})(${p}+√${r}) = ${p} + √${r} + ${p}√${r} + ${r} = ${p + r} + ${p + 1}√${r}`;
    return {
      tag: "2de–1ère",
      enonce: `Écrire sans radical au dénominateur : H = ${fracHTML(c, "√" + m + " − " + k)} ; I = ${fracHTML("1 + √" + r, p + " − √" + r)}.`,
      corr: `H = ${fracHTML(c + "(√" + m + " + " + k + ")", m + " − " + k * k)} = <b>${fracHTML(c + "(√" + m + " + " + k + ")", den1)}</b>. ` +
        `I = ${numI} sur ${p}²−${r} = ${denI} → <b>${fracHTML((p + r) + " + " + (p + 1) + "√" + r, denI)}</b>.`
    };
  }
];

/* ===================== T06 — proportionnalite & pourcentages ===================== */
MATH_BANKS.t06 = [
  function () {
    const prix = pick([64, 80, 120, 150, 90, 48]); const t = pick([10, 15, 20, 25]);
    const k = (1 + t / 100) * (1 - t / 100); const final = prix * k;
    const bilan = (k - 1) * 100;
    return {
      tag: "3e",
      enonce: `Un article à ${prix} € augmente de ${t} %, puis baisse de ${t} %. Quel est son prix final ? A-t-il retrouvé son prix initial ?`,
      corr: `${prix} × ${frFixed(1 + t / 100, 2)} × ${frFixed(1 - t / 100, 2)} = ${prix} × ${fr(k)} = <b>${frFixed(final, 2)} €</b>. ` +
        `Non : bilan = <b>${frFixed(bilan, 2)} %</b> (une hausse puis une baisse de même taux ne s'annulent jamais).`
    };
  },
  function () {
    const t = pick([25, 20, 50, 10]); const initial = pick([600, 800, 500, 1200, 400]);
    const val = initial * (1 + t / 100);
    const baisse = (1 - 1 / (1 + t / 100)) * 100;
    return {
      tag: "2de",
      enonce: `Après une hausse de ${t} %, un loyer vaut ${val} €. Quel était le loyer initial ? Quelle baisse en % faudrait-il pour y revenir ?`,
      corr: `Initial = ${val} ÷ ${frFixed(1 + t / 100, 2)} = <b>${initial} €</b>. ` +
        `Retour : ×${frFixed(1 / (1 + t / 100), 4)} soit <b>−${frFixed(baisse, 1)} %</b>.`
    };
  },
  function () {
    const t = pick([2, 3, 5, 4]); const K = pick([50, 100, 30]);
    const n = Math.ceil(Math.log(1 + K / 100) / Math.log(1 + t / 100));
    return {
      tag: "Tle",
      enonce: `Une population augmente de ${t} % par an. Exprimer P(n) en fonction de P(0). Au bout de combien d'années a-t-elle dépassé +${K} % ?`,
      corr: `P(n) = P(0) × ${frFixed(1 + t / 100, 2)}<sup>n</sup> (suite géométrique de raison ${frFixed(1 + t / 100, 2)}). ` +
        `On résout ${frFixed(1 + t / 100, 2)}<sup>n</sup> > ${frFixed(1 + K / 100, 2)} : n > ln(${frFixed(1 + K / 100, 2)})/ln(${frFixed(1 + t / 100, 2)}) ≈ ${frFixed(Math.log(1 + K / 100) / Math.log(1 + t / 100), 1)} → <b>n = ${n} ans</b>.`
    };
  }
];

/* ===================== T07 — calcul litteral ===================== */
MATH_BANKS.t07 = [
  function () {
    const a = ri(2, 4), b = ri(1, 5);       // A=(ax−b)²
    const c = ri(2, 5), d = ri(2, 6);       // B=(cx+d)(cx−d)
    const e = ri(2, 3), f = ri(1, 4), g = ri(2, 4), h = ri(1, 5), j = ri(2, 4), i = ri(1, 5);
    // C = e(ex? ) keep simple: C = 2(ax−b)² − (gx+h)(i−jx)
    // 2(ax−b)² = 2a²x² −4abx +2b² ; (gx+h)(i−jx) = -gj x² + (gi−hj)x + hi
    const Ca = 2 * a * a + g * j, Cb = -4 * a * b - (g * i - h * j), Cc = 2 * b * b - h * i;
    return {
      tag: "3e",
      enonce: `Développer et réduire : A = (${a}x − ${b})² ; B = (${c}x + ${d})(${c}x − ${d}) ; C = 2(${a}x − ${b})² − (${g}x + ${h})(${i} − ${j}x).`,
      corr: `A = <b>${quad(a * a, -2 * a * b, b * b)}</b>. B = <b>${quad(c * c, 0, -d * d)}</b>. ` +
        `C = (${quad(2 * a * a, -4 * a * b, 2 * b * b)}) − (${quad(-g * j, g * i - h * j, h * i)}) = <b>${quad(Ca, Cb, Cc)}</b>.`
    };
  },
  function () {
    const a = ri(2, 6), b = ri(2, 9);              // A = a x² + b x = x(ax+b)
    const p = ri(2, 5), q = ri(1, 4), r = ri(1, 5); // B = (p x)² − (q x + r)²
    const m = ri(2, 5);                              // D = x³ − m² x
    return {
      tag: "2de–1ère",
      enonce: `Factoriser : A = ${quad(a, b, 0)} ; B = ${p * p}x² − (${lin(q, r)})² ; D = x³ − ${m * m}x.`,
      corr: `A = <b>x(${lin(a, b)})</b>. ` +
        `B = (${lin(p, 0)} − (${lin(q, r)}))(${lin(p, 0)} + ${lin(q, r)}) = <b>(${lin(p - q, -r)})(${lin(p + q, r)})</b>. ` +
        `D = x(x² − ${m * m}) = <b>x(x − ${m})(x + ${m})</b>.`
    };
  },
  function () {
    const k = ri(2, 6);                  // E = e^(2x) − k e^x = e^x(e^x − k)
    const a = ri(2, 4);                  // F = (a e^x)² − 2(a e^x) + 1 = (a e^x − 1)²
    return {
      tag: "1ère–Tle",
      enonce: `Factoriser avec X = e<sup>x</sup> : E = e<sup>2x</sup> − ${k}e<sup>x</sup> ; F = ${a * a}e<sup>2x</sup> − ${2 * a}e<sup>x</sup> + 1.`,
      corr: `E = e<sup>x</sup>(e<sup>x</sup> − ${k}). ` +
        `F = (${a}e<sup>x</sup>)² − 2(${a}e<sup>x</sup>) + 1 = <b>(${a}e<sup>x</sup> − 1)²</b>.`
    };
  },
  function () {
    const k = ri(2, 9), p = ri(2, 9);
    return {
      tag: "2de ·",
      enonce: `Preuve : démontrer que la somme de deux entiers impairs est toujours paire (poser 2k+1 et 2p+1). Vérifier avec ${2 * k + 1} et ${2 * p + 1}.`,
      corr: `(2k+1) + (2p+1) = 2k + 2p + 2 = <b>2(k + p + 1)</b> : multiple de 2, donc pair. ` +
        `Vérif : ${2 * k + 1} + ${2 * p + 1} = ${2 * k + 1 + 2 * p + 1} = 2 × ${k + p + 1} ✔.`
    };
  }
];

/* ===================== T08 — equations & inequations ===================== */
MATH_BANKS.t08 = [
  function () {
    const a = ri(2, 5), b = pick([8, 12, 16, 10, 20]); // a x = x + b -> (a−1)x=b
    const sol1 = b / (a - 1);
    const c = ri(2, 6), d = ri(2, 7);                  // (x−c)(x+d)=0
    const e = ri(3, 8), f = ri(2, 5), g = ri(2, 5), h = ri(2, 4); // (e−fx)/(x−g)=h
    // e − f x = h(x − g) -> e + h g = (h + f) x
    const solr = (e + h * g) / (h + f);
    return {
      tag: "3e–2de",
      enonce: `Résoudre : ${a}x = x + ${b} ; (x − ${c})(x + ${d}) = 0 ; ${fracHTML(lin(-f, e), lin(1, -g))} = ${h}.`,
      corr: `① ${coefX(a - 1)} = ${b} → <b>x = ${fracView(new Frac(b, a - 1))}</b>. ② <b>x = ${c} ou x = −${d}</b>. ` +
        `③ V.I. x ≠ ${g} ; ${e} − ${f}x = ${h}(x − ${g}) → ${e + h * g} = ${h + f}x → <b>x = ${fracView(new Frac(e + h * g, h + f))}</b>.`
    };
  },
  function () {
    const c = ri(2, 9), a = ri(3, 6); let d = ri(2, 5); if (d === a) d = a === 5 ? 4 : 5;
    // (a x − 1)(x − c) − (x − c)(d x − 1) = (x−c)((a−d)x) = 0
    const q = ri(2, 5), p = ri(2, 6);
    // (x − p)(2x − q) = (2x − q)² -> (2x−q)((x−p)−(2x−q))=(2x−q)(−x + (q−p))=0
    return {
      tag: "2de–1ère",
      enonce: `Résoudre en factorisant : (${a}x − 1)(x − ${c}) − (x − ${c})(${d}x − 1) = 0 ; ` +
        `puis (x − ${p})(2x − ${q}) = (2x − ${q})².`,
      corr: `① (x − ${c})[(${a}x−1)−(${d}x−1)] = (x − ${c})(${coefX(a - d)}) = 0 → <b>x = ${c} ou x = 0</b>. ` +
        `② (2x − ${q})[(x − ${p}) − (2x − ${q})] = (2x − ${q})(−x ${withSign(q - p)}) = 0 → <b>x = ${fracView(new Frac(q, 2))} ou x = ${minus(q - p)}</b>.`
    };
  },
  function () {
    const a = pick([1, 2, 3]); const x1 = riNo0(-4, 4); let x2 = riNo0(-4, 5); if (x2 === x1) x2 += 1;
    const b = -a * (x1 + x2), c = a * x1 * x2; const D = b * b - 4 * a * c;
    const bb = ri(1, 3), cc = ri(Math.ceil(bb * bb / 4) + 1, 6); const D2 = bb * bb - 4 * cc; // < 0 garanti
    return {
      tag: "1ère",
      enonce: `Résoudre puis factoriser quand c'est possible : ${quad(a, b, c)} = 0 ; ${quad(1, bb, cc)} = 0.`,
      corr: `① Δ = ${minus(b)}² − 4×${a}×${minus(c)} = ${D} = ${Math.sqrt(D)}² → x = (${minus(-b)} ± ${Math.sqrt(D)})/${2 * a} → <b>x = ${minus(x1)} ou x = ${minus(x2)}</b> ; ` +
        `factorisation : <b>${a}(${xMinus(x1)})(${xMinus(x2)})</b>. ` +
        `② Δ = ${bb * bb} − ${4 * cc} = ${minus(D2)} < 0 → <b>pas de solution réelle</b>, pas de factorisation.`
    };
  },
  function () {
    const p = ri(2, 8), q = ri(2, 9); // (x − p)(−1 − q x) <= 0
    const r1 = -1 / q, r2 = p;
    return {
      tag: "1ère",
      enonce: `Résoudre avec un tableau de signes : (x − ${p})(−1 − ${q}x) ⩽ 0.`,
      corr: `Racines : ${p} et −1/${q}. Produit de deux facteurs : négatif à l'extérieur des racines → ` +
        `<b>S = ]−∞ ; −1/${q}] ∪ [${p} ; +∞[</b>.`
    };
  },
  function () {
    const S = pick([20, 24, 16, 30]); const k = ri(2, 4), m = ri(2, 4);
    const r1 = Math.min(k * m, S - k * m), r2 = Math.max(k * m, S - k * m); // racines symetriques
    const prod = r1 * r2;
    return {
      tag: "1ère ·",
      enonce: `Problème : x + y = ${S}. Montrer que « xy ⩾ ${prod} » équivaut à (${r1} − x)(${r2} − x) ⩽ 0, puis conclure.`,
      corr: `y = ${S} − x → P = x(${S} − x) = −x² + ${S}x. P ⩾ ${prod} ⇔ x² − ${S}x + ${prod} ⩽ 0 ⇔ ` +
        `(x − ${r1})(x − ${r2}) ⩽ 0. <b>S : x ∈ [${r1} ; ${r2}]</b>.`
    };
  }
];

/* ===================== T09 — fonctions ===================== */
MATH_BANKS.t09 = [
  function () {
    const r1 = ri(1, 3), r2 = ri(r1 + 1, 5); const b = r1 + r2, c = r1 * r2; // f=x²−bx+c
    const f = x => x * x - b * x + c;
    return {
      tag: "2de",
      enonce: `f(x) = ${quad(1, -b, c)}. Calculer f(0), f(1), f(2). Déterminer les antécédents de 0, puis de ${c}.`,
      corr: `f(0)=${f(0)}, f(1)=${f(1)}, f(2)=${f(2)}. ` +
        `Antécédents de 0 : (x − ${r1})(x − ${r2}) = 0 → <b>${r1} et ${r2}</b>. ` +
        `Antécédents de ${c} : x² − ${b}x = 0 → x(x − ${b}) = 0 → <b>0 et ${b}</b>.`
    };
  },
  function () {
    const x1 = ri(1, 3), y1 = ri(2, 8), x2 = x1 + ri(1, 3), y2 = y1 - ri(2, 6);
    const m = (y2 - y1) / (x2 - x1), p = y1 - m * x1;
    const root = -p / m;
    return {
      tag: "2de",
      enonce: `Déterminer la fonction affine f telle que f(${x1}) = ${y1} et f(${x2}) = ${y2}, puis étudier son signe.`,
      corr: `m = (${y2}−${y1})/(${x2}−${x1}) = ${fr(m)} ; ${y1} = ${fr(m)}×${x1} + p → p = ${fr(p)}. ` +
        `<b>f(x) = ${fr(m)}x ${withSign(p)}</b>. Racine ${fr(root)} ; ${m < 0 ? "m<0 → positif avant, négatif après" : "m>0 → négatif avant, positif après"}.`
    };
  },
  function () {
    const fmin = -ri(1, 4), f3 = ri(6, 12), a = (f3 - fmin) / 9;
    return {
      tag: "2de ·",
      enonce: `Tracer une courbe de f sur [−3 ; 3] vérifiant : f décroissante sur [−3;0], f(0) = ${fmin}, ` +
        `tangente horizontale en 0, axe des ordonnées axe de symétrie, f(3) = ${f3}.`,
      corr: `Par symétrie f croît sur [0;3], minimum ${fmin} en 0 (tangente plate), f(−3)=f(3)=${f3}. ` +
        `Exemple : f(x) = ${a === 1 ? "" : fr(a)}x² ${withSign(fmin)} (parabole). L'exercice teste la traduction conditions → dessin.`
    };
  }
];

/* ===================== T10 — derivation ===================== */
MATH_BANKS.t10 = [
  function () {
    const a = ri(2, 3), b = ri(2, 6), c = ri(2, 6), d = ri(1, 9); // f=ax³−bx²+cx+d
    const m = ri(2, 4), p = ri(1, 7);
    return {
      tag: "1ère–Tle",
      enonce: `Dériver et factoriser : f(x) = ${polyStr([[a, 3], [-b, 2], [c, 1], [d, 0]])} ; ` +
        `g(x) = x²e<sup>x</sup> ; h(x) = xe<sup>−x</sup> ; k(x) = e<sup>${m}x+${p}</sup>.`,
      corr: `f′ = ${quad(3 * a, -2 * b, c)}. g′ = 2xe<sup>x</sup> + x²e<sup>x</sup> = <b>xe<sup>x</sup>(2 + x)</b>. ` +
        `h′ = e<sup>−x</sup> − xe<sup>−x</sup> = <b>e<sup>−x</sup>(1 − x)</b>. k′ = <b>${m}e<sup>${m}x+${p}</sup></b>.`
    };
  },
  function () {
    const r1 = riNo0(-4, 2); let r2 = riNo0(r1 + 1, 5); // racines de f'
    const b = -3 * (r1 + r2), c = 6 * r1 * r2, d = ri(0, 40); // f=2x³+bx²+cx+d, f'=6(x−r1)(x−r2)
    const f = x => 2 * x ** 3 + b * x * x + c * x + d;
    return {
      tag: "1ère",
      enonce: `f(x) = ${polyStr([[2, 3], [b, 2], [c, 1], [d, 0]])}. Dresser le tableau de variations et l'équation de la tangente en x = 0.`,
      corr: `f′ = ${quad(6, 2 * b, c)} = 6(${xMinus(r1)})(${xMinus(r2)}). f croît sur ]−∞;${minus(r1)}], décroît sur [${minus(r1)};${minus(r2)}], croît sur [${minus(r2)};+∞[. ` +
        `f(${minus(r1)}) = ${minus(f(r1))} (max local), f(${minus(r2)}) = ${minus(f(r2))} (min local). ` +
        `Tangente : f′(0) = ${c}, f(0) = ${d} → <b>y = ${c}x ${withSign(d)}</b>.`
    };
  },
  function () {
    // A(x) = (x² + x) e^(−3x/2) ; A' = e^(−3x/2)(−3/2 x² + x/2 + 1)
    const r1 = 1, r2 = -2 / 3; // racines de 3x²−x−2
    return {
      tag: "Tle ·",
      enonce: `Optimisation : A(x) = (x² + x)e<sup>−3x/2</sup> sur [0 ; 3]. Dériver, factoriser, trouver x rendant l'aire maximale.`,
      corr: `A′(x) = (2x+1)e<sup>−3x/2</sup> − (3/2)(x²+x)e<sup>−3x/2</sup> = −½e<sup>−3x/2</sup>(3x² − x − 2). ` +
        `Racines du trinôme : x = 1 et x = −2/3. Sur [0;3] : A′ > 0 avant 1, < 0 après → <b>maximum en x = 1</b>.`
    };
  }
];

/* ===================== T11 — exponentielle & logarithme ===================== */
MATH_BANKS.t11 = [
  function () {
    const a = ri(2, 4), b = ri(1, 4), c = ri(1, 3), d = ri(1, 5);
    return {
      tag: "Tle",
      enonce: `Simplifier : A = e<sup>${a}x−${b}</sup>e<sup>−x+${b}</sup> ; B = ${fracHTML("e<sup>x</sup> + e<sup>−x</sup>", "e<sup>x</sup>")} ; C = e<sup>2x+${d}</sup> × e<sup>−x</sup>.`,
      corr: `A = e<sup>${a}x−${b}−x+${b}</sup> = <b>e<sup>${coefX(a - 1)}</sup></b>. B = <b>1 + e<sup>−2x</sup></b>. C = <b>e<sup>x+${d}</sup></b>.`
    };
  },
  function () {
    const a = ri(2, 4), b = ri(1, 4); // e^(−ax)=e^(x+b) -> −a x = x + b
    const r1 = ri(2, 4), r2 = -ri(3, 6);
    // e^(x²)=e^(c x + d) avec x² − (c x + d)=0 => x²−cx−d=0 de racines r1,r2
    const c = r1 + r2, d = -r1 * r2;
    return {
      tag: "Tle",
      enonce: `Résoudre : e<sup>−${a}x</sup> = e<sup>x+${b}</sup> ; e<sup>2x</sup> ⩽ 1 ; e<sup>x²</sup> = e<sup>${lin(c, d)}</sup> ; e<sup>−x</sup> ⩽ e<sup>x</sup>.`,
      corr: `① −${a}x = x+${b} → <b>x = ${fracView(new Frac(-b, a + 1))}</b>. ② 2x ⩽ 0 → <b>x ⩽ 0</b>. ` +
        `③ x² = ${lin(c, d)} → ${polyStr([[1, 2], [-c, 1], [-d, 0]])} = 0 → <b>x = ${r1} ou x = ${minus(r2)}</b>. ④ −x ⩽ x → <b>x ⩾ 0</b>.`
    };
  },
  function () {
    const p = pick([56, 24, 72, 48]), q = pick([7, 8, 6]), r = pick([4, 2, 8]);
    const e = ri(2, 4); // ln(x+1)=ln e + ln(x−1)? on garde forme: ln(x+1)=ln k + ln(x−1)
    const k = ri(2, 4);
    // x+1 = k(x−1) -> x+1=kx−k -> 1+k = (k−1)x
    const sol = (1 + k) / (k - 1);
    return {
      tag: "Tle",
      enonce: `a) Simplifier ln(${p}) − ln(${q}) + ln(${r}). b) Résoudre ln(x+1) = ln ${k} + ln(x−1).`,
      corr: `a) ln(${p}/${q} × ${r}) = ln ${p / q * r} = <b>ln ${p / q * r}</b>. ` +
        `b) Domaine x > 1. x+1 = ${k}(x−1) → ${1 + k} = ${coefX(k - 1)} → <b>x = ${fr(sol)}</b>.`
    };
  },
  function () {
    const r1 = ri(2, 4), r2 = 1; const s = r1 + r2, p = r1 * r2; // X²−sX+p, X=e^x>0
    return {
      tag: "Tle ·",
      enonce: `Résoudre e<sup>2x</sup> − ${s}e<sup>x</sup> + ${p} = 0 (changement de variable).`,
      corr: `X = e<sup>x</sup> > 0 : X² − ${s}X + ${p} = 0 → X = ${r2} ou X = ${r1}. ` +
        `Donc e<sup>x</sup> = ${r2} ou e<sup>x</sup> = ${r1} → <b>x = 0 ou x = ln ${r1}</b>.`
    };
  }
];

/* ===================== T12 — suites ===================== */
MATH_BANKS.t12 = [
  function () {
    const u0 = ri(4, 10), r = ri(2, 5), N = ri(10, 14);
    const uN = u0 + N * r;
    const S = (N + 1) * (u0 + uN) / 2;
    const thr = pick([100, 150, 120]); const n0 = Math.floor((thr - u0) / r) + 1;
    return {
      tag: "1ère",
      enonce: `(u<sub>n</sub>) arithmétique, u<sub>0</sub> = ${u0}, r = ${r}. Exprimer u<sub>n</sub>, calculer u<sub>${N}</sub>, puis S = u<sub>0</sub> + … + u<sub>${N}</sub>. Plus petit n tel que u<sub>n</sub> > ${thr} ?`,
      corr: `u<sub>n</sub> = ${u0} + ${r}n ; u<sub>${N}</sub> = ${uN} ; S = ${N + 1} × (${u0}+${uN})/2 = <b>${S}</b>. ` +
        `${u0} + ${r}n > ${thr} → <b>n = ${n0}</b>.`
    };
  },
  function () {
    const u1 = ri(2, 5), q = pick([2, 3]); const N = ri(8, 10);
    const uN = u1 * q ** (N - 1);
    const S = u1 * (q ** N - 1) / (q - 1); // u1..uN, N termes
    return {
      tag: "1ère",
      enonce: `(u<sub>n</sub>) géométrique, u<sub>1</sub> = ${u1}, q = ${q}. Calculer u<sub>${N}</sub> et S = u<sub>1</sub> + … + u<sub>${N}</sub>.`,
      corr: `u<sub>${N}</sub> = ${u1}×${q}<sup>${N - 1}</sup> = <b>${uN}</b>. ` +
        `S = ${u1}(1−${q}<sup>${N}</sup>)/(1−${q}) = <b>${S}</b> (${N} termes).`
    };
  },
  function () {
    return {
      tag: "Tle",
      enonce: `Démontrer par récurrence que pour tout n ∈ ℕ : 2<sup>n</sup> ⩾ n + 1.`,
      corr: `<b>Init.</b> n=0 : 2⁰ = 1 ⩾ 1 ✔. <b>Hérédité :</b> on suppose 2<sup>n</sup> ⩾ n+1. ` +
        `Alors 2<sup>n+1</sup> = 2×2<sup>n</sup> ⩾ 2(n+1) = 2n+2 ⩾ n+2. Donc P(n+1) vraie. ` +
        `<b>Conclusion :</b> vrai pour tout n ∈ ℕ.`
    };
  },
  function () {
    const don = pick([2000, 2500, 1500]); const days = ri(13, 15); const start = pick([1, 2, 3]);
    const recu = don * days;
    const donne = start * (3 ** days - 1) / (3 - 1) / 100; // centimes -> euros
    return {
      tag: "1ère ·",
      enonce: `Pari : je te donne ${don} € par jour pendant ${days} jours ; en échange tu me donnes ${start} centime(s) le jour 1, puis chaque jour le triple de la veille. Acceptes-tu ?`,
      corr: `Tu reçois ${recu} €. Tu donnes ${start} × (3<sup>${days}</sup> − 1)/(3 − 1) centimes ≈ <b>${frFixed(donne, 0)} €</b>. ` +
        `${donne > recu ? "Refuse" : "Accepte"} ! La croissance géométrique écrase la croissance linéaire.`
    };
  }
];

/* ===================== T13 — geometrie ===================== */
MATH_BANKS.t13 = [
  function () {
    const trip = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]);
    const k = pick([1, 2, 3]); const a = trip[0] * k, b = trip[1] * k, c = trip[2] * k;
    let p, q, r; do { p = ri(5, 10); q = ri(6, 12); r = ri(9, 14); } while (p * p + q * q === r * r || p >= q || q >= r);
    return {
      tag: "4e",
      enonce: `Un triangle a pour côtés ${a}, ${b} et ${c}. Est-il rectangle ? Même question pour ${p}, ${q} et ${r}.`,
      corr: `${a}² + ${b}² = ${a * a + b * b} = ${c}² → <b>rectangle</b> (c'est ${k}×(${trip[0]},${trip[1]},${trip[2]})). ` +
        `${p}² + ${q}² = ${p * p + q * q} ≠ ${r * r} = ${r}² → <b>non rectangle</b>.`
    };
  },
  function () {
    const ang = pick([["π/6", "1/2", "√3/2"], ["π/4", "√2/2", "√2/2"], ["π/3", "√3/2", "1/2"]]);
    return {
      tag: "1ère",
      enonce: `a) Calculer cos²(${ang[0]}) + sin²(${ang[0]}) sans calculatrice. b) En utilisant π/12 = π/3 − π/4, calculer cos(π/12).`,
      corr: `a) <b>1</b> (identité cos²+sin²=1). ` +
        `b) cos(π/12) = cos(π/3)cos(π/4) + sin(π/3)sin(π/4) = (1/2)(√2/2) + (√3/2)(√2/2) = <b>(√2 + √6)/4</b>.`
    };
  },
  function () {
    const eq = pick([
      ["2cos²x − 1 = 0", "cos²x = 1/2 → cos x = ±√2/2", "{π/4 ; 3π/4 ; 5π/4 ; 7π/4}"],
      ["2sin²x − 1 = 0", "sin²x = 1/2 → sin x = ±√2/2", "{π/4 ; 3π/4 ; 5π/4 ; 7π/4}"],
      ["4cos²x − 3 = 0", "cos x = ±√3/2", "{π/6 ; 5π/6 ; 7π/6 ; 11π/6}"]
    ]);
    return {
      tag: "Tle",
      enonce: `Résoudre dans [0 ; 2π[ : ${eq[0]}.`,
      corr: `${eq[1]} → <b>x ∈ ${eq[2]}</b>.`
    };
  }
];

/* ===================== T14 — vecteurs & geometrie analytique ===================== */
MATH_BANKS.t14 = [
  function () {
    const A = [riNo0(-3, 3), riNo0(-3, 3)];
    const ux = riNo0(2, 5), uy = riNo0(1, 4); const B = [A[0] + ux, A[1] + uy];
    const C = [A[0] + uy, A[1] - ux]; // AC perpendiculaire a AB, meme norme -> isocele rectangle
    const AB = [B[0] - A[0], B[1] - A[1]], AC = [C[0] - A[0], C[1] - A[1]];
    const dot = AB[0] * AC[0] + AB[1] * AC[1];
    const n2 = ux * ux + uy * uy;
    const t = ri(2, 3); const D = [A[0] + t * ux, A[1] + t * uy]; // aligne avec AB
    return {
      tag: "2de–1ère",
      enonce: `A(${A[0]};${A[1]}), B(${B[0]};${B[1]}), C(${C[0]};${C[1]}). Calculer AB⃗, AC⃗, leurs longueurs. ` +
        `Nature du triangle ABC ? Les points A, B, D(${D[0]};${D[1]}) sont-ils alignés ?`,
      corr: `AB⃗(${AB[0]};${AB[1]}), AC⃗(${AC[0]};${AC[1]}). AB = AC = √${n2} → <b>isocèle en A</b> ` +
        `(et AB⃗·AC⃗ = ${dot} = 0 → <b>rectangle isocèle</b>). ` +
        `AD⃗(${D[0] - A[0]};${D[1] - A[1]}) : det(AB⃗,AD⃗) = ${AB[0] * (D[1] - A[1]) - AB[1] * (D[0] - A[0])} → <b>alignés</b>.`
    };
  },
  function () {
    const A = [ri(0, 3), ri(0, 3)]; const m = riNo0(-4, 4); const B = [A[0] + 1, A[1] + m];
    const p = A[1] - m * A[0]; const C = [riNo0(-4, 4), ri(5, 12)];
    const pPar = C[1] - m * C[0];
    const mp = new Frac(-1, m); const pPerp = mp.mul(-C[0]).add(C[1]);
    return {
      tag: "1ère",
      enonce: `A(${A[0]};${A[1]}), B(${B[0]};${B[1]}). Donner une équation de (AB), de la parallèle Δ à (AB) passant par C(${C[0]};${C[1]}), puis de la perpendiculaire δ à (AB) passant par C.`,
      corr: `m = ${minus(m)} → (AB) : <b>y = ${coefX(m)} ${withSign(p)}</b>. Δ (même pente) : <b>y = ${coefX(m)} ${withSign(pPar)}</b>. ` +
        `δ : pente ${fracView(mp)} → <b>y = ${mp.isInt() ? coefX(mp.n) : fracView(mp) + "x"} ${signedFrac(pPerp)}</b>.`
    };
  },
  function () {
    const R = [riNo0(-3, 3), riNo0(-3, 3)];
    const S = [R[0] + riNo0(2, 6), R[1] + riNo0(-4, -1)];
    const T = [R[0] + riNo0(2, 4), R[1] + riNo0(4, 8)];
    const RS = [S[0] - R[0], S[1] - R[1]], RT = [T[0] - R[0], T[1] - R[1]];
    const dot = RS[0] * RT[0] + RS[1] * RT[1];
    const nRS = RS[0] ** 2 + RS[1] ** 2, nRT = RT[0] ** 2 + RT[1] ** 2;
    const cos = dot / Math.sqrt(nRS * nRT); const ang = Math.acos(cos);
    return {
      tag: "1ère",
      enonce: `R(${R[0]};${R[1]}), S(${S[0]};${S[1]}), T(${T[0]};${T[1]}). Calculer RS⃗·RT⃗, RS, RT, puis l'angle SRT (en radian).`,
      corr: `RS⃗(${RS[0]};${RS[1]}), RT⃗(${RT[0]};${RT[1]}) : produit scalaire = <b>${dot}</b>. ` +
        `RS = √${nRS}, RT = √${nRT} → cos = ${frFixed(cos, 4)} → <b>angle ≈ ${frFixed(ang, 2)} rad</b>.`
    };
  }
];

/* ===================== T15 — probabilites ===================== */
MATH_BANKS.t15 = [
  function () {
    const ff = [ri(150, 230), ri(150, 230), ri(150, 230)];
    const gg = [ri(150, 230), ri(150, 230), ri(150, 230)];
    const tot = ff.concat(gg).reduce((a, b) => a + b, 0);
    const sec = ff[0] + gg[0];
    return {
      tag: "1ère",
      enonce: `Lycée — Filles : ${ff[0]} (2de), ${ff[1]} (1ère), ${ff[2]} (Tle) ; Garçons : ${gg[0]} (2de), ${gg[1]} (1ère), ${gg[2]} (Tle). ` +
        `On choisit un élève au hasard. Calculer P(seconde), P(fille de 1ère), P(fille | seconde), P(terminale | garçon).`,
      corr: `Total = ${tot}. P(2de) = ${sec}/${tot} ≈ ${frFixed(sec / tot, 3)}. P(F∩1ère) = ${ff[1]}/${tot} ≈ ${frFixed(ff[1] / tot, 3)}. ` +
        `P(F|2de) = ${ff[0]}/${sec} ≈ ${frFixed(ff[0] / sec, 3)}. P(Tle|G) = ${gg[2]}/${gg[0] + gg[1] + gg[2]} ≈ ${frFixed(gg[2] / (gg[0] + gg[1] + gg[2]), 3)}.`
    };
  },
  function () {
    const pU = pick([0.6, 0.7, 0.8]); const rU = pick([0.02, 0.03, 0.04]), rV = pick([0.05, 0.06]);
    const PE = pU * rU + (1 - pU) * rV; const PUE = pU * rU / PE;
    return {
      tag: "1ère",
      enonce: `${Math.round(pU * 100)} % des paquets viennent de U, le reste de V. ${Math.round(rU * 100)} % du sucre de U est extra-fin, ${Math.round(rV * 100)} % de celui de V. ` +
        `a) Arbre pondéré. b) P(extra-fin) ? c) Sachant qu'un paquet est extra-fin, probabilité qu'il vienne de U ?`,
      corr: `b) P(E) = ${pU}×${rU} + ${frFixed(1 - pU, 1)}×${rV} = <b>${frFixed(PE, 4)}</b>. ` +
        `c) P(U|E) = ${frFixed(pU * rU, 4)}/${frFixed(PE, 4)} = <b>${frFixed(PUE, 3)}</b> (formule de Bayes).`
    };
  },
  function () {
    const n = ri(4, 7);
    const p = 1 - (5 / 6) ** n;
    return {
      tag: "Tle",
      enonce: `On lance ${n} fois un dé équilibré. Probabilité d'obtenir au moins un 6 ?`,
      corr: `P = 1 − (5/6)<sup>${n}</sup> = <b>${frFixed(p, 3)}</b> (réflexe du contraire : « au moins un » = 1 − « aucun »).`
    };
  }
];

/* montage */
mountBanks({ skin: "math", banks: MATH_BANKS });
