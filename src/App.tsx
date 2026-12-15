import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { SessionProvider } from './lib/session'
import Jour from './pages/Jour'
import Presences from './pages/Presences'
import Comportement from './pages/Comportement'
import Eleves from './pages/Eleves'
import Eleve from './pages/Eleve'
import NouvelleLecon from './pages/NouvelleLecon'
import Lecon from './pages/Lecon'
import Fiches from './pages/Fiches'
import Travaux from './pages/Travaux'
import Travail from './pages/Travail'
import Ressources from './pages/Ressources'
import Stats from './pages/Stats'
import Points from './pages/Points'
import PhotoFiche from './pages/PhotoFiche'
import Quiz from './pages/Quiz'
import QuizEcran from './pages/QuizEcran'
import QuizQuestions from './pages/QuizQuestions'
import Jouer from './pages/Jouer'
import { Page, Vide } from './components/ui'

export default function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          <Route path="jouer/:code" element={<Jouer />} />
          <Route path="jouer" element={<Jouer />} />
          <Route element={<Layout />}>
            <Route index element={<Jour />} />
            <Route path="presences" element={<Presences />} />
            <Route path="comportement" element={<Comportement />} />
<Route path="points" element={<Points />} />
<Route path="quiz" element={<Quiz />} />
<Route path="quiz/:id" element={<QuizEcran />} />
<Route path="quiz/:id/questions" element={<QuizQuestions />} />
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
      </BrowserRouter>
    </SessionProvider>
  )
}
