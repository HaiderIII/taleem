"""Rendu HTML des fiches : enonce (a donner a l'eleve) + corrige (prof).

HTML imprimable (Ctrl+P). Le rendu mathematique utilise MathJax (chargé
depuis un CDN) pour une belle ecriture (\\dfrac, racines, exposants).
"""
from __future__ import annotations

import html
from pathlib import Path

from .core import mathify
from .students import OUTPUT

_MJ = ("<script>window.MathJax={tex:{inlineMath:[['\\\\(','\\\\)']]},"
       "svg:{fontCache:'global'}};</script>"
       "<script async src='https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js'></script>")

_CSS = """
* { box-sizing: border-box; }
body { font-family: Georgia, 'Times New Roman', serif; margin: 2.2cm;
       color: #111; line-height: 1.5; }
h1 { font-size: 20px; margin: 0 0 2px; }
.meta { color: #555; font-size: 13px; margin-bottom: 18px; }
ol { padding-left: 1.4em; }
li { margin: 0 0 13px; font-size: 16px; page-break-inside: avoid; }
.tag { color: #888; font-size: 11px; margin-left: 6px; }
.ans { color: #1a5; font-weight: bold; }
.steps { color: #444; font-size: 13px; margin-top: 3px; }
.line { display:block; }
@media print { body { margin: 1.6cm; } .noprint { display: none; } }
.noprint { background:#f2f2f2; padding:8px 12px; border-radius:6px;
           font-family: sans-serif; font-size:13px; margin-bottom:18px; }
"""

_LEVEL_LABEL = {"3e": "3e", "2nde": "Seconde", "1ere": "Premiere", "term": "Terminale"}


def _esc(s):
    return html.escape(str(s))


def _show(ex):
    """Question/reponse : LaTeX pour les maths, texte sinon. Retourne (q, a)."""
    if ex.subject == "math":
        return mathify(ex.question), mathify(ex.answer)
    return _esc(ex.question), _esc(ex.answer)


def _page(title, meta, body):
    return f"""<!doctype html><html lang="fr"><head><meta charset="utf-8">
<title>{_esc(title)}</title><style>{_CSS}</style>{_MJ}</head><body>
<h1>{_esc(title)}</h1><div class="meta">{_esc(meta)}</div>
<div class="noprint">Imprime cette page avec Ctrl+P (ou Cmd+P).</div>
{body}</body></html>"""


def render(student, items, wid):
    """Ecrit enonce + corrige, renvoie (chemin_enonce, chemin_corrige)."""
    niveau = _LEVEL_LABEL.get(student["level"], student["level"])
    meta = f"{student['name']} — {niveau} — fiche {wid}"

    # --- enonce ---
    lis = []
    for ex in items:
        q, _a = _show(ex)
        lis.append(
            f'<li>{q}'
            f'<span class="tag">[{_esc(ex.topic_label)}]</span></li>')
    enonce = _page(f"Entrainement — {niveau}", meta,
                   "<ol>" + "".join(lis) + "</ol>")

    # --- corrige ---
    clis = []
    for ex in items:
        q, a = _show(ex)
        steps = "".join(f'<span class="line">{_esc(s)}</span>' for s in ex.steps)
        clis.append(
            f'<li>{q}'
            f'<span class="tag">[{_esc(ex.topic_label)}]</span><br>'
            f'<span class="ans">Reponse : {a}</span>'
            f'<div class="steps">{steps}</div></li>')
    corrige = _page(f"CORRIGE — {niveau}", meta,
                    "<ol>" + "".join(clis) + "</ol>")

    p_en = OUTPUT / f"{wid}_enonce.html"
    p_co = OUTPUT / f"{wid}_corrige.html"
    p_en.write_text(enonce, encoding="utf-8")
    p_co.write_text(corrige, encoding="utf-8")
    return p_en, p_co
