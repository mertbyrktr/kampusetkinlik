import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, error, restore } = useAuth()
  const location = useLocation()
  if (loading) return <p role="status">Yükleniyor…</p>
  if (error) return <><p role="alert">{error}</p><button onClick={() => void restore()}>Tekrar dene</button></>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}
