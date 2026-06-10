"""Profils eleves, moteur adaptatif et stockage des fiches.

Stockage : SQLite (un seul fichier, persistant), table `students` et `worksheets`,
chaque ligne contenant le dict JSON correspondant. Les memes structures de
donnees qu'avant sont conservees ; seule la couche de persistance change.
Les fiches imprimables HTML restent ecrites dans data/output/.

Chemin de la base : variable d'env TALEEM_DB sinon app/data/taleem.db.
"""
from __future__ import annotations

import json
import os
import random
import re
import sqlite3
import time
from pathlib import Path

from . import gen_math   # noqa: F401  (enregistre les generateurs)
from . import gen_physique  # noqa: F401
from . import gen_francais  # noqa: F401
from .core import REGISTRY, eligible_topics

DATA = Path(__file__).parent / "data"
OUTPUT = DATA / "output"
DATA.mkdir(parents=True, exist_ok=True)
OUTPUT.mkdir(parents=True, exist_ok=True)

DB_PATH = Path(os.environ.get("TALEEM_DB", DATA / "taleem.db"))

LEVELS = ["3e", "2nde", "1ere", "term"]


def slugify(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


# --------------------------------------------------------------------------
# Base de donnees
# --------------------------------------------------------------------------
def _db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with _db() as conn:
        conn.execute("CREATE TABLE IF NOT EXISTS students("
                     "slug TEXT PRIMARY KEY, data TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS worksheets("
                     "id TEXT PRIMARY KEY, data TEXT NOT NULL)")


init_db()


# --------------------------------------------------------------------------
# Profils
# --------------------------------------------------------------------------
def add_student(name, level, subjects):
    if level not in LEVELS:
        raise ValueError(f"Niveau invalide : {level} (attendu : {LEVELS})")
    data = {
        "slug": slugify(name),
        "name": name,
        "level": level,
        "subjects": subjects,
        "stats": {},          # topic -> {"seen": n, "correct": m}
        "history": [],        # [{ts, topic, correct}]
    }
    save_student(data)
    return data


def load_student(name):
    slug = slugify(name)
    with _db() as conn:
        row = conn.execute("SELECT data FROM students WHERE slug=?", (slug,)).fetchone()
    if row is None:
        raise FileNotFoundError(f"Eleve introuvable : {name}")
    return json.loads(row["data"])


def save_student(data):
    blob = json.dumps(data, ensure_ascii=False)
    with _db() as conn:
        conn.execute("INSERT INTO students(slug, data) VALUES(?, ?) "
                     "ON CONFLICT(slug) DO UPDATE SET data=excluded.data",
                     (data["slug"], blob))


def list_students():
    with _db() as conn:
        rows = conn.execute("SELECT data FROM students").fetchall()
    out = [json.loads(r["data"]) for r in rows]
    out.sort(key=lambda s: s["name"].lower())
    return out


def delete_student(name):
    slug = slugify(name)
    with _db() as conn:
        conn.execute("DELETE FROM students WHERE slug=?", (slug,))


# --------------------------------------------------------------------------
# Moteur adaptatif
# --------------------------------------------------------------------------
def topic_weight(stats, topic):
    """Poids de tirage : un topic peu vu ou souvent rate remonte."""
    s = stats.get(topic)
    if not s or s["seen"] == 0:
        return 3.0                      # priorite aux topics jamais travailles
    error_rate = 1 - s["correct"] / s["seen"]
    return 1.0 + 4.0 * error_rate       # plus d'erreurs -> plus de poids


def build_worksheet(student, n=20, subject=None):
    """Tire n exercices ponderes selon les points faibles de l'eleve."""
    subjects = student["subjects"]
    if subject:
        subjects = [subject]
    topics = eligible_topics(student["level"], subjects)
    if not topics:
        raise ValueError("Aucun topic disponible pour ce niveau/matiere.")

    ids = list(topics)
    weights = [topic_weight(student["stats"], t) for t in ids]

    items = []
    for i in range(n):
        tid = random.choices(ids, weights=weights, k=1)[0]
        items.append(REGISTRY[tid]["fn"]())
    return items


def build_from_topics(topic_ids):
    """Rejoue exactement la meme liste de types d'exercices (memes chapitres,
    meme ordre) mais avec de nouveaux nombres. Pour redonner chaque semaine
    la meme fiche avec d'autres chiffres."""
    items = []
    for tid in topic_ids:
        meta = REGISTRY.get(tid)
        if meta:
            items.append(meta["fn"]())
    return items


def save_worksheet(student, items):
    wid = time.strftime("%Y%m%d-%H%M%S") + f"-{int(time.time()*1000) % 1000:03d}"
    data = {
        "id": wid,
        "student": student["slug"],
        "level": student["level"],
        "items": [
            {"n": i + 1, "topic": ex.topic, "label": ex.topic_label,
             "question": ex.question, "answer": ex.answer, "steps": ex.steps}
            for i, ex in enumerate(items)
        ],
    }
    with _db() as conn:
        conn.execute("INSERT OR REPLACE INTO worksheets(id, data) VALUES(?, ?)",
                     (wid, json.dumps(data, ensure_ascii=False)))
    return wid


def load_worksheet(wid):
    with _db() as conn:
        row = conn.execute("SELECT data FROM worksheets WHERE id=?", (wid,)).fetchone()
    if row is None:
        raise FileNotFoundError(f"Fiche introuvable : {wid}")
    return json.loads(row["data"])


# --------------------------------------------------------------------------
# Saisie des resultats -> mise a jour du modele
# --------------------------------------------------------------------------
def record_results(student_name, wid, wrong_numbers):
    """wrong_numbers : liste des numeros d'exercices rates (1-based)."""
    student = load_student(student_name)
    ws = load_worksheet(wid)
    wrong = set(wrong_numbers)
    ts = int(time.time())
    for item in ws["items"]:
        topic = item["topic"]
        correct = item["n"] not in wrong
        s = student["stats"].setdefault(topic, {"seen": 0, "correct": 0})
        s["seen"] += 1
        if correct:
            s["correct"] += 1
        student["history"].append({"ts": ts, "topic": topic, "correct": correct})
    save_student(student)
    return student
