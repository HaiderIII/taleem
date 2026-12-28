import { useState, type FormEvent } from 'react'
import { useSession } from '../lib/session'
import Logo from './Logo'
import { Button, Champ, Erreur, Input } from './ui'

export default function Connexion() {
  const { connecter } = useSession()
  const [prenom, setPrenom] = useState(() => localStorage.getItem('taleem-prenom') ?? '')
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setEnvoi(true); setErreur(null)
    try {
      await connecter(code, prenom)
      localStorage.setItem('taleem-prenom', prenom.trim())
    } catch (err) {
      setErreur((err as Error).message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <main className="colonne flex min-h-screen flex-col justify-center py-12">
      <div className="mx-auto w-full max-w-sm">
        <Logo className="mb-6 h-20 w-20" />
        <h1 className="text-heading font-semibold">Taleem</h1>
        <p className="mt-2 text-body text-muted">Le suivi de l’aide aux devoirs. Entre ton prénom et le code de l’association.</p>
        <form onSubmit={envoyer} className="mt-8 space-y-5">
          <Champ label="Ton prénom" aide="Il signe les notes que tu laisses aux autres bénévoles.">
            <Input value={prenom} onChange={e => setPrenom(e.target.value)} autoComplete="given-name" required maxLength={30} />
          </Champ>
          <Champ label="Code de l’association">
            <Input type="password" value={code} onChange={e => setCode(e.target.value)} autoComplete="current-password" required />
          </Champ>
          {erreur && <Erreur>{erreur}</Erreur>}
          <Button variant="primary" type="submit" disabled={envoi} className="w-full">{envoi ? 'Connexion…' : 'Entrer'}</Button>
        </form>
      </div>
    </main>
  )
}
