import { lazy, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './Layout'
import { DraftContext, emptyDraft } from '@/lib/draft'
import About from '@/features/about/About'
import History from '@/features/history/History'
import Predict from '@/features/predict/Predict'

// Loaded on demand: only this page needs the maths typesetting library.
const HowItWorks = lazy(() => import('@/features/how-it-works/HowItWorks'))

const TITLES: Record<string, string> = {
  '/history': 'History',
  '/how-it-works': 'How it works',
  '/about': 'About',
}

export default function App() {
  const draft = useState(emptyDraft)
  const { pathname, hash } = useLocation()

  useEffect(() => {
    document.title = TITLES[pathname] ? `${TITLES[pathname]} - cella` : 'cella'
  }, [pathname])

  // A link to a section scrolls there itself; this would run after it and undo it.
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <DraftContext value={draft}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Predict />} />
          <Route path="history" element={<History />} />
          <Route path="how-it-works" element={<HowItWorks />} />
          <Route path="about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DraftContext>
  )
}
