/** Appels à l'API du Worker. Une session expirée renvoie à l'écran de connexion. */

export class ErreurApi extends Error {
  constructor(public status: number, message: string, public donnees?: Record<string, unknown>) { super(message) }
}

export const EVENEMENT_DECONNEXION = 'taleem:deconnexion'

async function appel<T>(chemin: string, init: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${chemin}`, { credentials: 'same-origin', ...init })
  } catch {
    throw new ErreurApi(0, 'Pas de connexion internet.')
  }
  if (res.status === 401 && chemin !== '/session') window.dispatchEvent(new Event(EVENEMENT_DECONNEXION))
  if (!res.ok) {
    const corps = await res.json().catch(() => null) as ({ error?: string } & Record<string, unknown>) | null
    throw new ErreurApi(res.status, corps?.error ?? `Erreur ${res.status}.`, corps ?? undefined)
  }
  return res.json() as Promise<T>
}

const json = (method: string, corps: unknown): RequestInit => ({
  method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps),
})

export const api = {
  get:    <T>(chemin: string) => appel<T>(chemin),
  post:   <T>(chemin: string, corps: unknown = {}) => appel<T>(chemin, json('POST', corps)),
  put:    <T>(chemin: string, corps: unknown) => appel<T>(chemin, json('PUT', corps)),
  patch:  <T>(chemin: string, corps: unknown) => appel<T>(chemin, json('PATCH', corps)),
  delete: <T>(chemin: string) => appel<T>(chemin, { method: 'DELETE' }),
  form:   <T>(chemin: string, donnees: FormData) => appel<T>(chemin, { method: 'POST', body: donnees }),
}
