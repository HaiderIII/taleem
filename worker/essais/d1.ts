import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Une base D1 en mémoire pour les essais des routes : node:sqlite, avec toutes les
 * migrations du dépôt. Couvre ce que le Worker utilise : prepare/bind, first, all, run,
 * raw, batch et exec.
 */
export function d1Memoire() {
  const db = new DatabaseSync(':memory:')
  const dossier = join(import.meta.dirname, '../../migrations')
  for (const f of readdirSync(dossier).filter(f => f.endsWith('.sql')).sort()) db.exec(readFileSync(join(dossier, f), 'utf8'))

  const valeur = (v: unknown) => v === undefined ? null : typeof v === 'boolean' ? Number(v) : v instanceof ArrayBuffer ? new Uint8Array(v) : v
  const ligne = (r: Record<string, unknown> | undefined) => r
  class Requete {
    constructor(readonly sql: string, readonly params: unknown[] = []) {}
    bind(...p: unknown[]) {
      // D1 accepte « ?1 », « ?2 »… : on les déplie en « ? » dans l'ordre où ils paraissent.
      const v = p.map(valeur), ordre: number[] = []
      const sql = this.sql.replace(/\?(\d+)/g, (_, n) => { ordre.push(Number(n) - 1); return '?' })
      return new Requete(sql, ordre.length ? ordre.map(i => v[i]) : v)
    }
    private st() { return db.prepare(this.sql) }
    async first<T>(col?: string) {
      const r = ligne(this.st().get(...(this.params as never[])) as Record<string, unknown> | undefined)
      return (r ? col ? r[col] : r : null) as T
    }
    async all() { return { results: (this.st().all(...(this.params as never[])) as Record<string, unknown>[]).map(ligne), success: true, meta: {} } }
    async raw() { return (this.st().all(...(this.params as never[])) as Record<string, unknown>[]).map(r => Object.values(r)) }
    async run() {
      const st = this.st()
      if (/^\s*(SELECT|WITH)\b/i.test(this.sql) && !/\b(INSERT|UPDATE|DELETE)\b/i.test(this.sql)) return this.all()
      const r = st.run(...(this.params as never[]))
      return { results: [], success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }
    }
  }
  return {
    sqlite: db,
    prepare: (sql: string) => new Requete(sql),
    async batch(l: Requete[]) {
      db.exec('BEGIN')
      try { const r = []; for (const q of l) r.push(await q.run()); db.exec('COMMIT'); return r } catch (e) { db.exec('ROLLBACK'); throw e }
    },
    async exec(sql: string) { db.exec(sql); return { count: 0, duration: 0 } },
  }
}
