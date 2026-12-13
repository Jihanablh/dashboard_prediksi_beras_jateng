import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { Layout } from './components/Layout'
import { regions } from './data/dashboardData'

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })))
const PriceHetPage = lazy(() => import('./pages/PriceHetPage').then((module) => ({ default: module.PriceHetPage })))
const MapPage = lazy(() => import('./pages/MapPage').then((module) => ({ default: module.MapPage })))
const StatisticsPage = lazy(() => import('./pages/StatisticsPage').then((module) => ({ default: module.StatisticsPage })))
const RegionDirectoryPage = lazy(() => import('./pages/RegionDirectoryPage').then((module) => ({ default: module.RegionDirectoryPage })))
const PredictionPage = lazy(() => import('./pages/PredictionPage').then((module) => ({ default: module.PredictionPage })))
const PredictionDetailPage = lazy(() => import('./pages/PredictionDetailPage').then((module) => ({ default: module.PredictionDetailPage })))
const EvaluationPage = lazy(() => import('./pages/EvaluationPage').then((module) => ({ default: module.EvaluationPage })))
const MethodologyPage = lazy(() => import('./pages/MethodologyPage').then((module) => ({ default: module.MethodologyPage })))
const AboutPage = lazy(() => import('./pages/AboutPage').then((module) => ({ default: module.AboutPage })))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })))

function LegacyDetailRedirect() {
  const { id } = useParams()
  const location = useLocation()
  const region = regions.find((item) => item.id === id || item.code === id)
  return <Navigate to={`/wilayah/${region?.code ?? id ?? ''}${location.search}`} replace />
}

export function App() {
  return (
    <Suspense fallback={<div className="route-loading" role="status"><span className="skeleton-line" />Memuat halaman…</div>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="eksplorasi/harga-het" element={<PriceHetPage />} />
          <Route path="eksplorasi/peta" element={<MapPage />} />
          <Route path="eksplorasi/statistika" element={<StatisticsPage />} />
          <Route path="wilayah" element={<RegionDirectoryPage />} />
          <Route path="wilayah/:code" element={<PredictionDetailPage />} />
          <Route path="prediksi" element={<PredictionPage />} />
          <Route path="evaluasi-model" element={<EvaluationPage />} />
          <Route path="metodologi" element={<MethodologyPage />} />
          <Route path="tentang" element={<AboutPage />} />
          <Route path="kabupaten-kota/:id" element={<LegacyDetailRedirect />} />
          <Route path="prediksi/:id" element={<LegacyDetailRedirect />} />
          <Route path="analisis" element={<Navigate to="/eksplorasi/harga-het" replace />} />
          <Route path="evaluasi" element={<Navigate to="/evaluasi-model" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
