import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })))
const PredictionPage = lazy(() => import('./pages/PredictionPage').then((module) => ({ default: module.PredictionPage })))
const PredictionDetailPage = lazy(() => import('./pages/PredictionDetailPage').then((module) => ({ default: module.PredictionDetailPage })))
const AnalysisPage = lazy(() => import('./pages/AnalysisPage').then((module) => ({ default: module.AnalysisPage })))
const EvaluationPage = lazy(() => import('./pages/EvaluationPage').then((module) => ({ default: module.EvaluationPage })))
const AboutPage = lazy(() => import('./pages/AboutPage').then((module) => ({ default: module.AboutPage })))

export function App() {
  return (
    <Suspense fallback={<div className="route-loading" role="status">Memuat halaman…</div>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="prediksi" element={<PredictionPage />} />
          <Route path="prediksi/:id" element={<PredictionDetailPage />} />
          <Route path="analisis" element={<AnalysisPage />} />
          <Route path="evaluasi" element={<EvaluationPage />} />
          <Route path="tentang" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
