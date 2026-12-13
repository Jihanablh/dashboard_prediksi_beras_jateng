import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { Layout } from './components/Layout'
import { regions } from './data/dashboardData'

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })))
const PredictionDetailPage = lazy(() => import('./pages/PredictionDetailPage').then((module) => ({ default: module.PredictionDetailPage })))
const EvaluationPage = lazy(() => import('./pages/EvaluationPage').then((module) => ({ default: module.EvaluationPage })))
const AboutPage = lazy(() => import('./pages/AboutPage').then((module) => ({ default: module.AboutPage })))

function LegacyDashboardRedirect() { const location = useLocation(); return <Navigate to={`/${location.search}`} replace /> }
function LegacyDetailRedirect() {
  const { id } = useParams(); const location = useLocation()
  const region = regions.find((item) => item.id === id || item.code === id)
  return <Navigate to={`/wilayah/${region?.code ?? id ?? ''}${location.search}`} replace />
}

export function App() {
  return (
    <Suspense fallback={<div className="route-loading" role="status">Memuat halaman…</div>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="prediksi" element={<LegacyDashboardRedirect />} />
          <Route path="prediksi/:id" element={<LegacyDetailRedirect />} />
          <Route path="analisis" element={<LegacyDashboardRedirect />} />
          <Route path="wilayah/:code" element={<PredictionDetailPage />} />
          <Route path="kabupaten-kota/:id" element={<LegacyDetailRedirect />} />
          <Route path="evaluasi" element={<EvaluationPage />} />
          <Route path="tentang" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
