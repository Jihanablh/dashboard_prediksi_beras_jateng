import { Navigate, useLocation } from 'react-router-dom'
export function PredictionPage() { const location = useLocation(); return <Navigate to={`/${location.search}`} replace /> }
