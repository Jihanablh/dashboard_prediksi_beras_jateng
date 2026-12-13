import { Navigate, useLocation } from 'react-router-dom'
export function AnalysisPage() { const location = useLocation(); return <Navigate to={`/${location.search}`} replace /> }
