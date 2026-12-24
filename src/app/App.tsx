import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './Layout'
import { DraftContext, emptyDraft } from '@/lib/draft'
import About from '@/features/about/About'
import History from '@/features/history/History'
import Predict from '@/features/predict/Predict'

const TITLES: Record<string, string> = {
  '/history': 'History',
  '/about': 'About',
}

export default function App() {
  const draft = useState(emptyDraft)
  const { pathname } = useLocation()

  useEffect(() => {
    const title = TITLES[pathname]
    document.title = title ? `${title} - cella` : 'cella'
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <DraftContext value={draft}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Predict />} />
          <Route path="history" element={<History />} />
          <Route path="about" element={<About />} />
          {/* A page that was removed: old links still land somewhere useful. */}
          <Route path="how-it-works" element={<Navigate to="/about" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DraftContext>
  )
}
