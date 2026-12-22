import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { SessionProvider } from './lib/session'
const Jour = lazy(() => import('./pages/Jour'))
const Presences = lazy(() => import('./pages/Presences'))
const Comportement = lazy(() => import('./pages/Comportement'))
const Eleves = lazy(() => import('./pages/Eleves'))
const Eleve = lazy(() => import('./pages/Eleve'))
const NouvelleLecon = lazy(() => import('./pages/NouvelleLecon'))
const Lecon = lazy(() => import('./pages/Lecon'))
const Fiches = lazy(() => import('./pages/Fiches'))
const Travaux = lazy(() => import('./pages/Travaux'))
const Travail = lazy(() => import('./pages/Travail'))
const Ressources = lazy(() => import('./pages/Ressources'))
const Stats = lazy(() => import('./pages/Stats'))
const Points = lazy(() => import('./pages/Points'))
const PhotoFiche = lazy(() => import('./pages/PhotoFiche'))
const Quiz = lazy(() => import('./pages/Quiz'))
const QuizEcran = lazy(() => import('./pages/QuizEcran'))
const QuizQuestions = lazy(() => import('./pages/QuizQuestions'))
const QuizBanque = lazy(() => import('./pages/QuizBanque'))
const QuizNouvelle = lazy(() => import('./pages/QuizNouvelle'))
const Remarques = lazy(() => import('./pages/Remarques'))
const Jeux = lazy(() => import('./pages/Jeux'))
const BonSens = lazy(() => import('./pages/BonSens'))
const Jouer = lazy(() => import('./pages/Jouer'))
import { Page, Vide } from './components/ui'
import { Outlet } from 'react-router-dom'
import Connexion from './components/Connexion'
import { useSession } from './lib/session'

/** Une page sans le menu du site, réservée aux bénévoles connectés. */
function Connecte() {
  const { prenom, pret } = useSession()
  if (!pret) return null
  return prenom ? <Outlet /> : <Connexion />
}

export default function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        {/* Chaque page se charge quand on l'ouvre (audit TAL-17) : /jouer reste légère pour les téléphones des élèves. */}
        <Suspense fallback={null}>
        <Routes>
          <Route path="jouer/:code" element={<Jouer />} />
          <Route path="jouer" element={<Jouer />} />
          {/* Le tableau du quiz, en plein écran : sans le menu du site, mais connecté. */}
          <Route element={<Connecte />}><Route path="quiz/:id" element={<QuizEcran />} /></Route>
          <Route element={<Layout />}>
            <Route index element={<Jour />} />
            <Route path="presences" element={<Presences />} />
            <Route path="comportement" element={<Comportement />} />
<Route path="points" element={<Points />} />
            <Route path="quiz" element={<Jeux />} />
            <Route path="quiz/direct" element={<Quiz />} />
<Route path="quiz/:id/questions" element={<QuizQuestions />} />
<Route path="quiz/banque" element={<QuizBanque />} />
          <Route path="quiz/banque/nouvelle" element={<QuizNouvelle />} />
          <Route path="remarques" element={<Remarques />} />
          <Route path="quiz/bon-sens" element={<BonSens />} />
<Route path="f" element={<PhotoFiche />} />
<Route path="f/:code" element={<PhotoFiche />} />
            <Route path="eleves" element={<Eleves />} />
            <Route path="eleves/:id" element={<Eleve />} />
            <Route path="eleves/:id/lecon" element={<NouvelleLecon />} />
            <Route path="lecons/:id" element={<Lecon />} />
            <Route path="travaux" element={<Travaux />} />
            <Route path="travaux/:id" element={<Travail />} />
            <Route path="fiches" element={<Fiches />} />
            <Route path="ressources" element={<Ressources />} />
            <Route path="stats" element={<Stats />} />
            <Route path="*" element={<Page><div className="pt-12"><Vide>Cette page n’existe pas.</Vide></div></Page>} />
          </Route>
        </Routes>
        </Suspense>
      </BrowserRouter>
    </SessionProvider>
  )
}
