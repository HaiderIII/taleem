"""Interface web de Taleem (application WSGI, bibliotheque standard).

- En local :   python taleem.py serve  ->  http://localhost:8770
- En ligne :   l'objet `application` est servi par un hebergeur WSGI
               (PythonAnywhere, gunicorn, etc.) via le fichier wsgi.py.

Mot de passe optionnel : si la variable d'env TALEEM_PASSWORD est definie,
l'acces demande une authentification (utile une fois en ligne).
Utilisateur par defaut : TALEEM_USER (sinon "prof").
"""
from __future__ import annotations

import base64
import html
import os
import platform
import webbrowser
from pathlib import Path
from urllib.parse import parse_qs, quote
from wsgiref.simple_server import make_server, WSGIRequestHandler

import random

PAGES_DIR = Path(__file__).resolve().parent / "pages"
_STATIC_CT = {".html": "text/html; charset=utf-8",
              ".js": "application/javascript; charset=utf-8",
              ".css": "text/css; charset=utf-8"}
# Fiches de revision riches (HTML autonomes) servies par /revision
REVISIONS = {
    "math": ("math.html", "📐 Maths", "Réflexes de calcul, 6e → Terminale"),
    "physique": ("physique.html", "⚛️ Physique-Chimie", "Automatismes & exos, 3e → Terminale"),
    "francais": ("francais.html", "✏️ Français", "Grammaire, dictées, jeux, CP → 3e"),
}

from . import students as st
from .core import REGISTRY, LEVEL_ORDER, THEMES, mathify, themes_for
from .worksheet import render

LEVEL_LABEL = {"3e": "3e", "2nde": "Seconde", "1ere": "Premiere", "term": "Terminale",
               "primaire": "Primaire", "college": "Collège"}
LEVEL_CLASS = {"3e": "lv3", "2nde": "lv2", "1ere": "lv1", "term": "lvt",
               "primaire": "lvp", "college": "lvc"}
SUBJ_ICON = {"math": "📐", "physique": "⚛️", "francais": "✏️"}

_FAVICON = ("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' "
            "viewBox='0 0 100 100'><text y='.9em' font-size='88'>📘</text></svg>")

# MathJax (CDN) : rend les \( ... \) en belle ecriture mathematique
_MATHJAX = ("<script>window.MathJax={tex:{inlineMath:[['\\\\(','\\\\)']]},"
            "svg:{fontCache:'global'}};</script>"
            "<script async src='https://cdn.jsdelivr.net/npm/"
            "mathjax@3/es5/tex-svg.js'></script>")


def show(ex_subject, text):
    """Rendu d'une expression : LaTeX pour les maths, texte sinon."""
    return mathify(text) if ex_subject == "math" else esc(text)

_CSS = """
:root{
  --bg:#f4f5fb; --card:#ffffff; --ink:#1f2430; --muted:#7c879b; --line:#e8ebf3;
  --brand:#6366f1; --brand2:#8b5cf6; --green:#10b981; --red:#ef4444; --amber:#f59e0b;
  --shadow:0 6px 24px rgba(40,46,90,.08); --radius:16px;
}
*{box-sizing:border-box;}
html,body{margin:0;}
body{font-family:'Segoe UI',system-ui,Roboto,Helvetica,Arial,sans-serif;
  background:var(--bg);color:var(--ink);line-height:1.5;}
a{color:inherit;text-decoration:none;}

/* topbar */
.topbar{background:linear-gradient(120deg,var(--brand),var(--brand2));color:#fff;
  padding:16px 0;box-shadow:var(--shadow);}
.topbar .in{max-width:920px;margin:0 auto;padding:0 20px;display:flex;
  align-items:center;justify-content:space-between;gap:12px;}
.brand{font-size:20px;font-weight:700;letter-spacing:.2px;display:flex;align-items:center;gap:10px;}
.brand .ur{font-weight:400;opacity:.85;font-size:18px;}
.brand .dot{font-size:22px;}
.topbar .tag{font-size:13px;opacity:.9;}
.topbar nav{display:flex;gap:8px;}
.topbar nav a{padding:7px 14px;border-radius:8px;font-size:14px;font-weight:600;
  background:rgba(255,255,255,.14);transition:background .12s ease;}
.topbar nav a:hover{background:rgba(255,255,255,.28);}
.topbar nav a.on{background:#fff;color:var(--brand);}

.wrap{max-width:920px;margin:30px auto;padding:0 20px;}
.page-h{display:flex;align-items:flex-end;justify-content:space-between;
  gap:14px;margin:0 0 18px;flex-wrap:wrap;}
.page-h h1{font-size:24px;margin:0;}
.page-h p{margin:2px 0 0;color:var(--muted);font-size:14px;}

.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);
  box-shadow:var(--shadow);padding:22px;margin-bottom:22px;}
.card h2{font-size:17px;margin:0 0 14px;}

/* student grid */
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;}
.stu{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);
  box-shadow:var(--shadow);padding:18px;display:flex;flex-direction:column;gap:12px;
  transition:transform .12s ease,box-shadow .12s ease;}
.stu:hover{transform:translateY(-2px);box-shadow:0 12px 30px rgba(40,46,90,.14);}
.stu .top{display:flex;align-items:center;gap:12px;}
.avatar{width:46px;height:46px;border-radius:50%;flex:none;display:grid;place-items:center;
  color:#fff;font-weight:700;font-size:17px;background:linear-gradient(135deg,var(--brand),var(--brand2));}
.stu .name{font-weight:700;font-size:16px;}
.stu .subj{color:var(--muted);font-size:13px;}
.stu .mini{font-size:13px;color:var(--muted);}
.stu .actions{display:flex;gap:8px;margin-top:auto;}

/* badges */
.badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;
  font-weight:600;background:#eef0fb;color:#4f46e5;}
.badge.lv3{background:#eef1f5;color:#475569;}
.badge.lv2{background:#e0f2fe;color:#0369a1;}
.badge.lv1{background:#ede9fe;color:#6d28d9;}
.badge.lvt{background:#fee2e2;color:#b91c1c;}
.badge.lvp{background:#dcfce7;color:#15803d;}
.badge.lvc{background:#fef9c3;color:#a16207;}

/* buttons */
.btn{display:inline-flex;align-items:center;gap:7px;border:0;cursor:pointer;
  background:linear-gradient(120deg,var(--brand),var(--brand2));color:#fff;
  padding:10px 16px;border-radius:10px;font-size:14px;font-weight:600;
  transition:filter .12s ease,transform .05s ease;}
.btn:hover{filter:brightness(1.06);} .btn:active{transform:translateY(1px);}
.btn.ghost{background:#f1f3fb;color:var(--brand);}
.btn.green{background:linear-gradient(120deg,#10b981,#059669);}
.btn.sm{padding:7px 12px;font-size:13px;}
.btn.block{width:100%;justify-content:center;}

/* forms */
.field{margin-bottom:14px;}
.field label{display:block;font-size:13px;font-weight:600;color:#52607a;margin-bottom:6px;}
input,select{width:100%;padding:11px 13px;border:1.5px solid var(--line);border-radius:10px;
  font-size:15px;background:#fcfcff;transition:border-color .12s ease,box-shadow .12s ease;}
input:focus,select:focus{outline:none;border-color:var(--brand);
  box-shadow:0 0 0 3px rgba(99,102,241,.15);}
.row{display:flex;gap:14px;flex-wrap:wrap;} .row>.field{flex:1;min-width:150px;}
.checks{display:flex;gap:18px;flex-wrap:wrap;}
.checks label{display:flex;align-items:center;gap:8px;font-size:14px;color:#3a4151;cursor:pointer;}
.checks input{width:auto;accent-color:var(--brand);}

/* exercise list */
.ex{list-style:none;padding:0;margin:0;}
.ex li{display:flex;gap:14px;padding:14px 4px;border-bottom:1px solid var(--line);align-items:flex-start;}
.ex li:last-child{border-bottom:0;}
.ex .num{flex:none;width:28px;height:28px;border-radius:8px;background:#f1f3fb;color:var(--brand);
  font-weight:700;display:grid;place-items:center;font-size:13px;margin-top:1px;}
.ex .body{flex:1;}
.ex .q{font-size:15.5px;}
.ex .tag{color:#aab2c5;font-size:12px;margin-left:6px;}
.ex .miss{flex:none;display:flex;align-items:center;gap:7px;font-size:12.5px;color:#94a0b5;
  cursor:pointer;user-select:none;margin-top:2px;}
.ex .miss input{width:18px;height:18px;accent-color:var(--red);}
details{margin-top:7px;} summary{cursor:pointer;color:var(--brand);font-size:13px;
  font-weight:600;list-style:none;}
summary::-webkit-details-marker{display:none;}
summary::before{content:"▸ ";} details[open] summary::before{content:"▾ ";}
.ans{margin-top:6px;color:var(--green);font-weight:700;}
.steps{color:#5b667b;font-size:13.5px;margin-top:3px;}
.steps div{margin:1px 0;}

/* progress */
.track{background:#eef0f6;border-radius:8px;height:12px;overflow:hidden;}
.track>span{display:block;height:100%;border-radius:8px;
  background:linear-gradient(90deg,#10b981,#34d399);}
.track.low>span{background:linear-gradient(90deg,#ef4444,#f87171);}
.track.mid>span{background:linear-gradient(90deg,#f59e0b,#fbbf24);}
.prog{display:grid;grid-template-columns:1fr 150px 90px;gap:14px;align-items:center;
  padding:11px 0;border-bottom:1px solid var(--line);}
.prog:last-child{border-bottom:0;}
.prog .lab{font-size:14px;} .prog .pct{font-size:13px;color:var(--muted);text-align:right;}
.prog.weak .lab{color:var(--red);font-weight:600;}

/* stat tiles */
.tiles{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:18px;}
.tile{flex:1;min-width:130px;background:var(--card);border:1px solid var(--line);
  border-radius:var(--radius);box-shadow:var(--shadow);padding:16px 18px;}
.tile .v{font-size:26px;font-weight:800;} .tile .k{color:var(--muted);font-size:13px;}

/* savebar */
.savebar{position:sticky;bottom:0;background:rgba(255,255,255,.92);backdrop-filter:blur(6px);
  border-top:1px solid var(--line);padding:14px;margin:0 -22px -22px;border-radius:0 0 var(--radius) var(--radius);
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}
.savebar .cnt{font-size:14px;color:var(--muted);}
.savebar .cnt b{color:var(--red);font-size:16px;}

.empty{text-align:center;color:var(--muted);padding:30px 10px;}
.empty .em{font-size:40px;display:block;margin-bottom:8px;}
.toolrow{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;}
.note{background:#eef2ff;border:1px solid #dfe5ff;color:#4338ca;border-radius:10px;
  padding:10px 14px;font-size:13.5px;margin-bottom:16px;}
footer{max-width:920px;margin:10px auto 40px;padding:0 20px;color:#aab2c5;font-size:12.5px;text-align:center;}
@media(max-width:560px){.prog{grid-template-columns:1fr 90px 60px;}}

/* catalogue par theme */
.filters{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:18px;}
.filters .lab{font-size:13px;color:var(--muted);margin-right:2px;}
.chipf{padding:6px 13px;border-radius:999px;font-size:13px;font-weight:600;
  background:#eef1f5;color:#52607a;border:1px solid var(--line);}
.chipf.on{background:linear-gradient(120deg,var(--brand),var(--brand2));color:#fff;border:0;}
.theme h2{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.theme .lv{display:flex;gap:5px;}
.cat{list-style:none;padding:0;margin:0;counter-reset:c;}
.cat li{padding:11px 2px;border-bottom:1px solid var(--line);}
.cat li:last-child{border-bottom:0;}
.cat .q{font-size:15.5px;}
.cat .meta{color:#aab2c5;font-size:12px;margin-left:6px;}
"""


def esc(s):
    return html.escape(str(s))


def u(s):
    """URL-encode pour un parametre de requete (?name=...)."""
    return quote(str(s))


def avatar(name):
    parts = [p for p in name.split() if p]
    ini = (parts[0][:1] + (parts[1][:1] if len(parts) > 1 else "")).upper() or "?"
    return ini


def lvl_badge(level):
    return f"<span class='badge {LEVEL_CLASS.get(level,'')}'>{LEVEL_LABEL.get(level, level)}</span>"


def page(title, body, script="", nav=""):
    def lnk(key, href, label):
        on = " on" if nav == key else ""
        return f"<a class='{on.strip()}' href='{href}'>{label}</a>"
    navbar = ("<nav>"
              + lnk("home", "/", "Accueil")
              + lnk("math", "/catalog?subject=math", "📐 Maths")
              + lnk("physique", "/catalog?subject=physique", "⚛️ Physique")
              + lnk("francais", "/catalog?subject=francais", "✏️ Français")
              + lnk("revision", "/revision", "📖 Révisions")
              + "</nav>")
    return (f"<!doctype html><html lang='fr'><head><meta charset='utf-8'>"
            f"<meta name='viewport' content='width=device-width,initial-scale=1'>"
            f"<link rel='icon' href=\"{_FAVICON}\">"
            f"<title>Taleem — {esc(title)}</title><style>{_CSS}</style>"
            f"{_MATHJAX}</head><body>"
            f"<div class='topbar'><div class='in'>"
            f"<a class='brand' href='/'><span class='dot'>📘</span>Taleem "
            f"<span class='ur'>تعلیم</span></a>"
            f"{navbar}"
            f"</div></div>"
            f"<div class='wrap'>{body}</div>"
            f"<footer>Taleem · application locale ({title}) — rien n'est mis en ligne</footer>"
            f"{script}</body></html>")


# --------------------------------------------------------------------------
# Vues
# --------------------------------------------------------------------------
def _overall(stats):
    seen = sum(v["seen"] for v in stats.values())
    correct = sum(v["correct"] for v in stats.values())
    rate = round(100 * correct / seen) if seen else None
    return seen, rate


def view_home():
    rows = st.list_students()
    if rows:
        cards = []
        for s in rows:
            seen, rate = _overall(s["stats"])
            name = esc(s["name"])
            subj = " ".join(SUBJ_ICON.get(x, "") for x in s["subjects"])
            mini = (f"{seen} exos · {rate}% de réussite" if rate is not None
                    else "aucun exercice encore")
            cards.append(f"""
            <div class='stu'>
              <div class='top'>
                <div class='avatar'>{esc(avatar(s['name']))}</div>
                <div><div class='name'>{name}</div>
                     <div class='subj'>{subj} {esc(', '.join(s['subjects']))}</div></div>
              </div>
              <div>{lvl_badge(s['level'])}</div>
              <div class='mini'>{mini}</div>
              <div class='actions'>
                <a class='btn sm' href='/generate?name={u(s['name'])}'>✏️ Fiche</a>
                <a class='btn sm ghost' href='/student?name={u(s['name'])}'>📊 Progression</a>
              </div>
            </div>""")
        liste = f"<div class='grid'>{''.join(cards)}</div>"
    else:
        liste = ("<div class='empty'><span class='em'>🎓</span>"
                 "Aucun élève pour l'instant.<br>Crée ton premier élève ci-dessous.</div>")

    levels = "".join(f"<option value='{lv}'>{LEVEL_LABEL[lv]}</option>" for lv in st.LEVELS)
    form = f"""
    <div class='card'>
      <h2>➕ Ajouter un élève</h2>
      <form method='post' action='/student-add'>
        <div class='row'>
          <div class='field'><label>Prénom</label><input name='name' required placeholder='Ex : Lina'></div>
          <div class='field'><label>Niveau</label><select name='level'>{levels}</select></div>
        </div>
        <div class='field'><label>Matières</label>
          <div class='checks'>
            <label><input type='checkbox' name='subjects' value='math' checked> 📐 Mathématiques</label>
            <label><input type='checkbox' name='subjects' value='physique' checked> ⚛️ Physique</label>
          </div>
        </div>
        <button class='btn' type='submit'>Créer l'élève</button>
      </form>
    </div>"""

    head = (f"<div class='page-h'><div><h1>Mes élèves</h1>"
            f"<p>{len(rows)} élève(s) · génère des fiches personnalisées et suis leur progression</p></div></div>")
    intro = ("<div class='note'>Onglets <b>📐 Maths</b> et <b>⚛️ Physique</b> en haut : "
             "tous les exercices classés par thème, 6 calculs par thème, avec un bouton "
             "« nouveaux nombres ».</div>")
    return page("Accueil", head + intro + liste + "<div style='height:22px'></div>" + form,
                nav="home")


# --------------------------------------------------------------------------
# Catalogue par theme (onglets Maths / Physique)
# --------------------------------------------------------------------------
SUBJECT_TITLE = {"math": "Mathématiques", "physique": "Physique-Chimie",
                 "francais": "Français"}
THEMES_KEYS = ("math", "physique", "francais")
SUBJECT_LEVELS = {"math": st.LEVELS, "physique": st.LEVELS,
                  "francais": ["primaire", "college"]}
PER_THEME = 6


def _levels_of(topic_ids):
    """Niveaux distincts couverts par une liste de topics, tries."""
    lv = set()
    for t in topic_ids:
        lv.update(REGISTRY[t]["levels"])
    return sorted(lv, key=lambda x: LEVEL_ORDER.get(x, 9))


def serve_static(filename):
    """Sert un fichier de app/pages/ (html/js/css). Renvoie (bytes, content_type) ou None."""
    name = os.path.basename(filename)            # pas de remontee de chemin
    f = PAGES_DIR / name
    ext = f.suffix.lower()
    if ext not in _STATIC_CT or not f.is_file():
        return None
    return f.read_bytes(), _STATIC_CT[ext]


def view_revision_index():
    cards = []
    for sid, (fname, label, desc) in REVISIONS.items():
        cards.append(f"""
        <div class='stu'>
          <div class='top'><div class='avatar'>{esc(label.split()[0])}</div>
            <div><div class='name'>{esc(' '.join(label.split()[1:]))}</div>
            <div class='subj'>{esc(desc)}</div></div></div>
          <div class='actions'>
            <a class='btn sm' target='_blank' href='/revision?subject={sid}'>📖 Ouvrir la fiche</a>
          </div>
        </div>""")
    head = ("<div class='page-h'><div><h1>Fiches de révision</h1>"
            "<p>Pages complètes par matière : cours, mémos, automatismes, exercices "
            "avec un bouton <b>« nouveaux chiffres »</b> sur chaque exercice, et jeux.</p></div></div>")
    note = ("<div class='note'>Chaque exercice se régénère : clique sur "
            "<b>🎲 nouveaux chiffres</b> pour obtenir le même type d'exercice avec d'autres "
            "valeurs (et sa correction recalculée). Idéal pour s'entraîner en boucle sur feuille.</div>")
    return page("Révisions", head + note + f"<div class='grid'>{''.join(cards)}</div>",
                nav="revision")


def view_revision(subject):
    if subject not in REVISIONS:
        return None
    served = serve_static(REVISIONS[subject][0])
    return served[0] if served else None


def view_catalog(subject, level):
    subject = subject if subject in THEMES_KEYS else "math"
    title = SUBJECT_TITLE[subject]

    # filtres de niveau (dependent de la matiere)
    chips = ([("all", "Tous niveaux")]
             + [(lv, LEVEL_LABEL[lv]) for lv in SUBJECT_LEVELS[subject]])
    chip_html = []
    for k, lab in chips:
        on = " on" if level == k else ""
        chip_html.append(f"<a class='chipf{on}' "
                         f"href='/catalog?subject={subject}&level={k}'>{esc(lab)}</a>")
    fbar = ("<div class='filters'><span class='lab'>Niveau :</span>"
            + "".join(chip_html) + "</div>")

    sections = []
    for theme, ids in themes_for(subject):
        topics = [t for t in ids if level == "all" or level in REGISTRY[t]["levels"]]
        if not topics:
            continue
        # 6 calculs en faisant tourner les types du theme (configurations variees)
        pool = topics[:]
        random.shuffle(pool)
        rows = []
        for i in range(PER_THEME):
            tid = pool[i % len(pool)]
            ex = REGISTRY[tid]["fn"]()
            steps = "".join(f"<div>{esc(s)}</div>" for s in ex.steps)
            lo = min(ex.levels, key=lambda x: LEVEL_ORDER.get(x, 9))
            rows.append(
                f"<li><span class='q'>{show(ex.subject, ex.question)}</span>"
                f"<span class='meta'>{lvl_badge(lo)} {esc(ex.topic_label)}</span>"
                f"<details><summary>réponse</summary>"
                f"<div class='ans'>{show(ex.subject, ex.answer)}</div>"
                f"<div class='steps'>{steps}</div></details></li>")
        badges = "".join(lvl_badge(lv) for lv in _levels_of(topics))
        sections.append(
            f"<div class='card theme'><h2>{esc(theme)} <span class='lv'>{badges}</span></h2>"
            f"<ol class='cat'>{''.join(rows)}</ol></div>")

    if not sections:
        sections = ["<div class='card'><div class='empty'>Aucun exercice pour ce niveau.</div></div>"]

    head = (f"<div class='page-h'><div><h1>{esc(title)} — par thème</h1>"
            f"<p>6 calculs par thème · déplie « réponse » pour vérifier</p></div>"
            f"<button class='btn' onclick='location.reload()'>🔄 Nouveaux nombres</button></div>")
    return page(title, head + fbar + "".join(sections), nav=subject)


def view_generate_form(name):
    s = st.load_student(name)
    subj = "".join(f"<option value='{x}'>{SUBJ_ICON.get(x,'')} {x}</option>" for x in s["subjects"])
    head = (f"<div class='page-h'><div><h1>✏️ Nouvelle fiche</h1>"
            f"<p>{esc(s['name'])} · {LEVEL_LABEL.get(s['level'], s['level'])}</p></div>"
            f"<a class='btn ghost sm' href='/'>← Accueil</a></div>")
    return page("Générer", head + f"""
    <div class='card'>
      <form method='get' action='/worksheet'>
        <input type='hidden' name='name' value='{esc(s['name'])}'>
        <div class='row'>
          <div class='field'><label>Nombre d'exercices</label>
            <input type='number' name='n' value='20' min='1' max='60'></div>
          <div class='field'><label>Matière</label>
            <select name='subject'><option value=''>📚 Toutes</option>{subj}</select></div>
        </div>
        <button class='btn block' type='submit'>Générer la fiche →</button>
      </form>
    </div>""")


def view_worksheet(name, n, subject):
    student = st.load_student(name)
    items = st.build_worksheet(student, n=n, subject=subject or None)
    return _worksheet_page(student, items)


def view_regenerate(wid):
    """Meme fiche, nouveaux chiffres : on rejoue les memes chapitres."""
    ws = st.load_worksheet(wid)
    student = st.load_student(ws["student"])
    topics = [it["topic"] for it in ws["items"]]
    items = st.build_from_topics(topics)
    return _worksheet_page(student, items)


def _worksheet_page(student, items):
    wid = st.save_worksheet(student, items)
    render(student, items, wid)

    rows = []
    for i, ex in enumerate(items, 1):
        steps = "".join(f"<div>{esc(s)}</div>" for s in ex.steps)
        rows.append(f"""
        <li>
          <div class='num'>{i}</div>
          <div class='body'>
            <div class='q'>{show(ex.subject, ex.question)} <span class='tag'>{esc(ex.topic_label)}</span></div>
            <details><summary>voir la réponse</summary>
              <div class='ans'>{show(ex.subject, ex.answer)}</div><div class='steps'>{steps}</div></details>
          </div>
          <label class='miss'><input type='checkbox' name='wrong' value='{i}'> raté</label>
        </li>""")

    head = (f"<div class='page-h'><div><h1>Fiche du jour</h1>"
            f"<p>{esc(student['name'])} · {LEVEL_LABEL.get(student['level'], student['level'])} · {len(items)} exercices</p></div>"
            f"<a class='btn ghost sm' href='/generate?name={u(student['name'])}'>↻ Régénérer</a></div>")
    body = head + f"""
    <div class='note'>Astuce : déplie « voir la réponse » pour corriger, coche les exercices
       <b>ratés</b>, puis enregistre — les chapitres faibles reviendront plus souvent.</div>
    <div class='toolrow'>
      <a class='btn sm' href='/regenerate?wid={wid}'>🔄 Nouveaux chiffres (mêmes exercices)</a>
      <a class='btn ghost sm' target='_blank' href='/print?wid={wid}&kind=enonce'>🖨️ Imprimer l'énoncé</a>
      <a class='btn ghost sm' target='_blank' href='/print?wid={wid}&kind=corrige'>🖨️ Imprimer le corrigé</a>
    </div>
    <form method='post' action='/record'>
      <input type='hidden' name='name' value='{esc(student['name'])}'>
      <input type='hidden' name='wid' value='{wid}'>
      <div class='card'>
        <ul class='ex'>{''.join(rows)}</ul>
        <div class='savebar'>
          <span class='cnt'><b id='cnt'>0</b> exercice(s) raté(s)
            · <a href='#' onclick='allRight();return false;' style='color:var(--brand);font-weight:600'>tout juste</a></span>
          <button class='btn green' type='submit'>💾 Enregistrer les résultats</button>
        </div>
      </div>
    </form>"""
    script = """<script>
      function upd(){document.getElementById('cnt').textContent=
        document.querySelectorAll('.ex input[type=checkbox]:checked').length;}
      function allRight(){document.querySelectorAll('.ex input[type=checkbox]')
        .forEach(function(c){c.checked=false;});upd();}
      document.addEventListener('change',upd);
    </script>"""
    return page("Fiche", body, script)


def view_student(name):
    s = st.load_student(name)
    seen, rate = _overall(s["stats"])
    weak = sum(1 for v in s["stats"].values() if v["correct"] / max(v["seen"], 1) < 0.6)
    tiles = f"""
    <div class='tiles'>
      <div class='tile'><div class='v'>{seen}</div><div class='k'>exercices travaillés</div></div>
      <div class='tile'><div class='v'>{rate if rate is not None else '—'}{'%' if rate is not None else ''}</div><div class='k'>réussite globale</div></div>
      <div class='tile'><div class='v'>{weak}</div><div class='k'>chapitres à renforcer</div></div>
    </div>"""

    if not s["stats"]:
        inner = ("<div class='empty'><span class='em'>📊</span>"
                 "Aucun résultat saisi pour l'instant.<br>Génère une fiche et enregistre les résultats.</div>")
    else:
        prog = sorted(s["stats"].items(), key=lambda kv: kv[1]["correct"] / max(kv[1]["seen"], 1))
        lines = []
        for tid, v in prog:
            r = 100 * v["correct"] / v["seen"]
            cls = "low" if r < 60 else ("mid" if r < 80 else "")
            weakcls = " weak" if r < 60 else ""
            lines.append(
                f"<div class='prog{weakcls}'><div class='lab'>{esc(tid)}</div>"
                f"<div class='track {cls}'><span style='width:{r:.0f}%'></span></div>"
                f"<div class='pct'>{r:.0f}% ({v['correct']}/{v['seen']})</div></div>")
        inner = f"<div class='card'><h2>Réussite par chapitre</h2>{''.join(lines)}</div>"

    head = (f"<div class='page-h'><div style='display:flex;align-items:center;gap:14px'>"
            f"<div class='avatar'>{esc(avatar(s['name']))}</div>"
            f"<div><h1>{esc(s['name'])}</h1><p>{LEVEL_LABEL.get(s['level'], s['level'])} · {esc(', '.join(s['subjects']))}</p></div></div>"
            f"<a class='btn sm' href='/generate?name={u(s['name'])}'>✏️ Nouvelle fiche</a></div>")
    return page("Progression", head + tiles + inner)


# --------------------------------------------------------------------------
# Application WSGI
# --------------------------------------------------------------------------
AUTH_USER = os.environ.get("TALEEM_USER", "prof")
AUTH_PASS = os.environ.get("TALEEM_PASSWORD")   # si defini -> auth requise


def _authorized(environ):
    if not AUTH_PASS:
        return True
    header = environ.get("HTTP_AUTHORIZATION", "")
    if header.startswith("Basic "):
        try:
            user, _, pwd = base64.b64decode(header[6:]).decode("utf-8").partition(":")
            return user == AUTH_USER and pwd == AUTH_PASS
        except Exception:
            return False
    return False


def _read_form(environ):
    try:
        length = int(environ.get("CONTENT_LENGTH") or 0)
    except ValueError:
        length = 0
    body = environ["wsgi.input"].read(length).decode("utf-8") if length else ""
    return parse_qs(body)


def _err_page(msg):
    return page("Erreur", f"<div class='card'><div class='empty'>Erreur : {esc(msg)}"
                "<br><br><a class='btn' href='/'>← Retour à l'accueil</a></div></div>")


def application(environ, start_response):
    """Point d'entree WSGI (local et hebergeur)."""
    if not _authorized(environ):
        start_response("401 Unauthorized",
                       [("WWW-Authenticate", 'Basic realm="Taleem"'),
                        ("Content-Type", "text/html; charset=utf-8")])
        return [b"<h3>Acces protege - identifiant requis.</h3>"]

    method = environ.get("REQUEST_METHOD", "GET")
    path = environ.get("PATH_INFO", "/")
    query = {k: v[0] for k, v in parse_qs(environ.get("QUERY_STRING", "")).items()}

    def resp(body, status="200 OK", ctype="text/html; charset=utf-8", extra=None):
        data = body.encode("utf-8") if isinstance(body, str) else body
        headers = [("Content-Type", ctype), ("Content-Length", str(len(data)))]
        start_response(status, headers + (extra or []))
        return [data]

    def redirect(loc):
        start_response("303 See Other", [("Location", loc), ("Content-Length", "0")])
        return [b""]

    try:
        if method == "GET":
            if path == "/":
                return resp(view_home())
            if path == "/catalog":
                return resp(view_catalog(query.get("subject", "math"),
                                         query.get("level", "all")))
            if path == "/revision":
                subject = query.get("subject", "")
                if not subject:
                    return resp(view_revision_index())
                body = view_revision(subject)
                if body is None:
                    return resp(page("404", "<div class='card'><div class='empty'>Fiche introuvable. "
                                     "<a href='/revision'>← Révisions</a></div></div>"), "404 Not Found")
                return resp(body)
            if path.startswith("/pages/"):
                served = serve_static(path[len("/pages/"):])
                if served is None:
                    return resp(b"", "404 Not Found", "text/plain; charset=utf-8")
                return resp(served[0], ctype=served[1])
            if path == "/generate":
                return resp(view_generate_form(query["name"]))
            if path == "/worksheet":
                return resp(view_worksheet(query["name"], int(query.get("n", 20)),
                                           query.get("subject", "")))
            if path == "/regenerate":
                return resp(view_regenerate(query["wid"]))
            if path == "/student":
                return resp(view_student(query["name"]))
            if path == "/print":
                f = st.OUTPUT / f"{query['wid']}_{query['kind']}.html"
                return resp(f.read_text(encoding="utf-8"))
            if path == "/favicon.ico":
                return resp(b"", "204 No Content")
            return resp(page("404", "<div class='card'><div class='empty'>Page introuvable. "
                             "<a href='/'>← Accueil</a></div></div>"), "404 Not Found")

        if method == "POST":
            form = _read_form(environ)
            if path == "/student-add":
                st.add_student(form["name"][0], form["level"][0], form.get("subjects", ["math"]))
                return redirect("/")
            if path == "/record":
                wrong = [int(x) for x in form.get("wrong", [])]
                st.record_results(form["name"][0], form["wid"][0], wrong)
                return redirect(f"/student?name={u(form['name'][0])}")
            return resp(page("404", "<div class='card'>Inconnu</div>"), "404 Not Found")

        return resp("Methode non supportee", "405 Method Not Allowed")
    except Exception as e:
        return resp(_err_page(e), "500 Internal Server Error")


# --------------------------------------------------------------------------
# Serveur local (developpement)
# --------------------------------------------------------------------------
def serve(port=8770, open_browser=True, host="127.0.0.1"):
    class Quiet(WSGIRequestHandler):
        def log_message(self, *a):
            pass

    server = None
    for p in range(port, port + 20):
        try:
            server = make_server(host, p, application, handler_class=Quiet)
            port = p
            break
        except OSError:
            continue
    if server is None:
        raise OSError(f"Aucun port libre entre {port} et {port + 19}.")

    url = f"http://localhost:{port}"
    is_wsl = "microsoft" in platform.release().lower()
    print("\n  📘  Taleem est en ligne !", flush=True)
    print(f"      Ouvre ton navigateur sur :  {url}", flush=True)
    print("      (si une autre page s'ouvre, c'est que tu utilises un mauvais port —", flush=True)
    print("       c'est bien l'adresse ci-dessus qui sert Taleem)\n", flush=True)
    if open_browser and not is_wsl:
        try:
            webbrowser.open(url)
        except Exception:
            pass
    elif is_wsl:
        print("      (WSL detecte : ouvre le lien manuellement dans ton navigateur Windows)\n", flush=True)
    print("      Ctrl+C pour arreter.\n", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  Arret du serveur. A bientot !\n")
        server.shutdown()
