import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, EVENEMENT_DECONNEXION } from './api'

interface Session { prenom: string | null; pret: boolean; connecter: (code: string, prenom: string) => Promise<void>; deconnecter: () => Promise<void> }

const Ctx = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [prenom, setPrenom] = useState<string | null>(null)
  const [pret, setPret] = useState(false)

  useEffect(() => {
    api.get<{ prenom: string }>('/session').then(s => setPrenom(s.prenom)).catch(() => setPrenom(null)).finally(() => setPret(true))
    const sortir = () => setPrenom(null)
    window.addEventListener(EVENEMENT_DECONNEXION, sortir)
    return () => window.removeEventListener(EVENEMENT_DECONNEXION, sortir)
  }, [])

  const connecter = useCallback(async (code: string, p: string) => {
    const s = await api.post<{ prenom: string }>('/session', { code, prenom: p })
    setPrenom(s.prenom)
  }, [])
  const deconnecter = useCallback(async () => {
    await api.delete('/session').catch(() => {})
    setPrenom(null)
  }, [])

  return <Ctx.Provider value={{ prenom, pret, connecter, deconnecter }}>{children}</Ctx.Provider>
}

export function useSession(): Session {
  const s = useContext(Ctx)
  if (!s) throw new Error('useSession hors de SessionProvider')
  return s
}
