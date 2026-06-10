"""Interface en ligne de commande du generateur de soutien scolaire."""
from __future__ import annotations

import argparse

from . import students as st
from .core import eligible_topics
from .worksheet import render


def cmd_student_add(args):
    subjects = [s.strip() for s in args.subjects.split(",") if s.strip()]
    data = st.add_student(args.name, args.level, subjects)
    print(f"Eleve cree : {data['name']} ({data['level']}) — matieres : {', '.join(subjects)}")


def cmd_student_list(args):
    rows = st.list_students()
    if not rows:
        print("Aucun eleve. Cree-en un avec : student-add --name ... --level ... --subjects ...")
        return
    for s in rows:
        seen = sum(v["seen"] for v in s["stats"].values())
        print(f"- {s['name']:<20} {s['level']:<5} [{', '.join(s['subjects'])}]  "
              f"{seen} exos travailles")


def cmd_topics(args):
    level = args.level
    subs = ["math", "physique"]
    topics = eligible_topics(level, subs)
    print(f"Topics pour le niveau {level} :")
    for tid, meta in sorted(topics.items(), key=lambda kv: kv[1]["subject"]):
        print(f"  [{meta['subject']:<8}] {tid:<20} {meta['label']}")


def cmd_generate(args):
    student = st.load_student(args.name)
    items = st.build_worksheet(student, n=args.n, subject=args.subject)
    wid = st.save_worksheet(student, items)
    p_en, p_co = render(student, items, wid)
    print(f"Fiche generee (id {wid}) — {len(items)} exercices")
    print(f"  Enonce  : {p_en}")
    print(f"  Corrige : {p_co}")
    print(f"\nApres correction, saisis les erreurs :")
    print(f"  record --name \"{student['name']}\" --worksheet {wid} --wrong 2,5,7")


def cmd_record(args):
    wrong = [int(x) for x in args.wrong.split(",") if x.strip()] if args.wrong else []
    student = st.record_results(args.name, args.worksheet, wrong)
    print(f"Resultats enregistres pour {student['name']}.")
    cmd_stats(args)


def cmd_stats(args):
    student = st.load_student(args.name)
    if not student["stats"]:
        print(f"{student['name']} : aucun resultat saisi pour l'instant.")
        return
    print(f"\nProgression de {student['name']} ({student['level']}) :")
    rows = sorted(student["stats"].items(),
                  key=lambda kv: kv[1]["correct"] / max(kv[1]["seen"], 1))
    for tid, s in rows:
        rate = 100 * s["correct"] / s["seen"]
        bar = "#" * int(rate // 10) + "." * (10 - int(rate // 10))
        flag = "  <-- a travailler" if rate < 60 else ""
        print(f"  {tid:<20} {bar} {rate:5.0f}%  ({s['correct']}/{s['seen']}){flag}")


def cmd_serve(args):
    from .webapp import serve
    serve(port=args.port, open_browser=not args.no_open)


def build_parser():
    p = argparse.ArgumentParser(
        prog="taleem", description="Taleem — generateur d'exercices de soutien scolaire (math/physique).")
    sub = p.add_subparsers(dest="cmd", required=True)

    a = sub.add_parser("student-add", help="Creer un eleve")
    a.add_argument("--name", required=True)
    a.add_argument("--level", required=True, choices=st.LEVELS)
    a.add_argument("--subjects", default="math,physique",
                   help="liste separee par des virgules (defaut: math,physique)")
    a.set_defaults(func=cmd_student_add)

    a = sub.add_parser("student-list", help="Lister les eleves")
    a.set_defaults(func=cmd_student_list)

    a = sub.add_parser("topics", help="Lister les types d'exercices d'un niveau")
    a.add_argument("--level", required=True, choices=st.LEVELS)
    a.set_defaults(func=cmd_topics)

    a = sub.add_parser("generate", help="Generer une fiche personnalisee")
    a.add_argument("--name", required=True)
    a.add_argument("--n", type=int, default=20)
    a.add_argument("--subject", choices=["math", "physique"],
                   help="restreindre a une matiere")
    a.set_defaults(func=cmd_generate)

    a = sub.add_parser("record", help="Saisir les erreurs d'une fiche")
    a.add_argument("--name", required=True)
    a.add_argument("--worksheet", required=True)
    a.add_argument("--wrong", default="", help="numeros rates, ex: 2,5,7 (vide = tout juste)")
    a.set_defaults(func=cmd_record)

    a = sub.add_parser("stats", help="Voir la progression d'un eleve")
    a.add_argument("--name", required=True)
    a.set_defaults(func=cmd_stats)

    a = sub.add_parser("serve", help="Lancer le site web local (navigateur)")
    a.add_argument("--port", type=int, default=8770,
                   help="port de depart (un port libre est choisi automatiquement)")
    a.add_argument("--no-open", action="store_true", help="ne pas ouvrir le navigateur")
    a.set_defaults(func=cmd_serve)

    return p


def main(argv=None):
    parser = build_parser()
    args = parser.parse_args(argv)
    args.func(args)


if __name__ == "__main__":
    main()
