/* ============================================================
   Taleem — moteur d'exercices regenerables (cote client)
   Chaque exercice est une fonction generatrice qui renvoie
   { ...enonce, ...correction } a partir de nombres aleatoires.
   Un bouton "Nouveaux chiffres" rejoue la generatrice et
   remplace l'exercice EN GARDANT sa forme.
   Tout le calcul des reponses est exact (entiers / Fraction).
   ============================================================ */
"use strict";

/* ---------- generateurs de hasard ---------- */
function ri(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function pick(arr) { return arr[ri(0, arr.length - 1)]; }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function riNo0(a, b) { let x = 0; while (x === 0) x = ri(a, b); return x; }
function sample(arr, k) { return shuffle(arr).slice(0, k); }

/* ---------- format francais ---------- */
function fr(x, digits) {
  // nombre -> chaine francaise (virgule decimale), arrondi a `digits` significatifs
  if (typeof x !== "number") return String(x);
  if (Number.isInteger(x)) return String(x);
  let s = (digits ? Number(x.toPrecision(digits)) : x).toString();
  return s.replace(".", ",");
}
function frFixed(x, d) { return x.toFixed(d).replace(".", ","); }
/* notation scientifique francaise avec exposant en exposant Unicode : 7,00×10⁶ */
const _SUPMAP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
function sci(x, d) {
  if (x === 0) return "0";
  const [m, e] = x.toExponential(d === undefined ? 1 : d).split("e");
  const exp = String(parseInt(e, 10)).split("").map(c => _SUPMAP[c]).join("");
  return m.replace(".", ",") + "×10" + exp;
}
/* signe explicite : +3, -5  (pour ecrire des chaines d'operations) */
function withSign(x) { return (x < 0 ? "− " : "+ ") + fr(Math.abs(x)); }
/* "(−5)" ou "7" : parenthese si negatif */
function par(x) { return x < 0 ? "(−" + Math.abs(x) + ")" : String(x); }
/* remplace le tiret ASCII par le vrai signe moins typographique */
function minus(s) { return String(s).replace(/-/g, "−"); }

/* ---------- arithmetique exacte ---------- */
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }

class Frac {
  constructor(n, d = 1) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    this.n = n / g; this.d = d / g;
  }
  static of(x) { return x instanceof Frac ? x : new Frac(x, 1); }
  add(o) { o = Frac.of(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Frac.of(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Frac.of(o); return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { o = Frac.of(o); return new Frac(this.n * o.d, this.d * o.n); }
  neg() { return new Frac(-this.n, this.d); }
  isInt() { return this.d === 1; }
  val() { return this.n / this.d; }
}

/* ---------- HTML pour notations maths (memes classes que les pages) ---------- */
function fracHTML(n, d) {
  return `<span class="frac"><span class="n">${n}</span><span class="d">${d}</span></span>`;
}
/* Fraction reduite -> HTML (entier si denominateur 1, signe devant) */
function fracView(f) {
  f = Frac.of(f);
  if (f.isInt()) return String(f.n);
  const sign = f.n < 0 ? "−" : "";
  return sign + fracHTML(Math.abs(f.n), f.d);
}
function sup(b, e) { return `${b}<sup>${e}</sup>`; }
function sq(b) { return `${b}<sup>2</sup>`; }

/* decompose n = a*racine(b) avec b minimal (pour les racines carrees) */
function simplRoot(n) {
  let a = 1, b = n;
  for (let k = Math.floor(Math.sqrt(n)); k >= 2; k--) {
    if (b % (k * k) === 0) { a *= k; b /= (k * k); }
  }
  return { a, b }; // n = a*sqrt(b)
}
function rootHTML(a, b) {
  if (b === 1) return String(a);
  const coef = a === 1 ? "" : a;
  return `${coef}√${b}`;
}

/* ---------- petit CSS injecte (bouton de regeneration) ---------- */
(function injectCSS() {
  const css = `
  .regen{cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit;
    border-radius:6px;font-size:.72rem;padding:2px 8px;margin-left:8px;opacity:.65;
    font-family:system-ui,sans-serif;font-weight:600;white-space:nowrap;vertical-align:middle;}
  .regen:hover{opacity:1;}
  .exo-allregen{cursor:pointer;border:1px solid var(--margin-red,#c0392b);
    background:transparent;color:var(--margin-red,#c0392b);border-radius:999px;
    font-size:.74rem;font-weight:700;padding:4px 12px;margin-left:auto;
    font-family:system-ui,sans-serif;}
  .exo-allregen:hover{background:var(--margin-red,#c0392b);color:#fff;}
  .exo-hl{animation:exoflash .6s ease;}
  @keyframes exoflash{from{background:#fff7cc;}to{background:transparent;}}
  `;
  const s = document.createElement("style");
  s.textContent = css;
  document.head.appendChild(s);
})();

/* ---------- rendu d'un exercice MATHS ---------- */
function renderMathExo(gen, idx) {
  const wrap = document.createElement("div");
  wrap.className = "exo";
  function build() {
    const e = gen();
    wrap.innerHTML =
      `<div class="enonce"><span class="tag">${e.tag}</span><b>${idx + 1}.</b> ${e.enonce}` +
      `<button class="regen" title="Genere d'autres nombres">🎲 nouveaux chiffres</button></div>` +
      `<details><summary>Voir la correction</summary><div class="corr">${e.corr}</div></details>`;
    wrap.querySelector(".regen").addEventListener("click", function () {
      build(); wrap.classList.remove("exo-hl"); void wrap.offsetWidth; wrap.classList.add("exo-hl");
    });
  }
  build();
  return wrap;
}

/* ---------- rendu d'un exercice PHYSIQUE ---------- */
const PILL_CLASS = { "3e": "p3e", "2de": "p2de", "1ere": "p1ere", "tle": "ptle" };
function renderPhysExo(gen, themeNum, idx) {
  const wrap = document.createElement("div");
  wrap.className = "exo";
  function build() {
    const e = gen();
    const pills = (e.pills || []).map(p => `<span class="pill ${PILL_CLASS[p] || ""}">${p === "tle" ? "Tle" : p === "1ere" ? "1ère" : p}</span>`).join("");
    const ctx = e.ctx ? ` <span class="ctx">${e.ctx}</span>` : "";
    wrap.innerHTML =
      `<div class="exo-head">${pills} Exercice ${themeNum}.${idx + 1} — ${e.title}${ctx}` +
      `<button class="regen" title="Genere d'autres nombres">🎲 nouveaux chiffres</button></div>` +
      `<div class="exo-body">${e.enonce}` +
      `<details class="corr"><summary>Correction</summary><div class="corr-body">${e.corr}</div></details>` +
      `</div>`;
    wrap.querySelector(".regen").addEventListener("click", function () {
      build(); wrap.classList.remove("exo-hl"); void wrap.offsetWidth; wrap.classList.add("exo-hl");
    });
  }
  build();
  return wrap;
}

/* ---------- montage automatique au chargement ---------- */
function mountBanks(opts) {
  // opts.skin : "math" | "phys"
  // opts.banks : { sectionId : [gen, gen, ...] }
  document.querySelectorAll("section.theme").forEach(function (sec) {
    const bank = opts.banks[sec.id];
    if (!bank || !bank.length) return;

    if (opts.skin === "math") {
      const host = sec.querySelector(".bloc.exos");
      if (!host) return;
      host.querySelectorAll(".exo").forEach(e => e.remove());
      const h3 = host.querySelector("h3");
      // bouton "tout regenerer" a cote du titre
      addAllRegen(h3, () => rebuildMath(host, bank));
      rebuildMath(host, bank);
    } else if (opts.skin === "phys") {
      const host = sec.querySelector(".theme-body");
      if (!host) return;
      host.querySelectorAll(".exo").forEach(e => e.remove());
      const themeNum = parseInt(sec.id.replace(/\D/g, ""), 10);
      bank.forEach((gen, i) => host.appendChild(renderPhysExo(gen, themeNum, i)));
    }
  });
}

function rebuildMath(host, bank) {
  host.querySelectorAll(".exo").forEach(e => e.remove());
  bank.forEach((gen, i) => host.appendChild(renderMathExo(gen, i)));
}

function addAllRegen(h3, fn) {
  if (!h3 || h3.querySelector(".exo-allregen")) return;
  h3.style.display = "flex";
  h3.style.alignItems = "center";
  const b = document.createElement("button");
  b.className = "exo-allregen";
  b.textContent = "🎲 tout régénérer";
  b.addEventListener("click", fn);
  h3.appendChild(b);
}
