import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import * as authService from '../api/auth-service'
import { errorMessage, isUnauthorized, TOKEN_KEY } from '../api/client'
import type { Credentials, User } from '../types/user'
interface AuthValue {
  user: User | null
  loading: boolean
  error: string
  login: (data: Credentials) => Promise<void>
  logout: () => void
  restore: () => Promise<void>
}
const AuthContext = createContext<AuthValue | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY))
  const [error, setError] = useState('')
  const version = useRef(0)
  async function restore() {
    const requestVersion = ++version.current
    if (!localStorage.getItem(TOKEN_KEY)) { setLoading(false); return }
    setLoading(true)
    setError('')
    try {
      const current = await authService.getCurrentUser()
      if (version.current === requestVersion) setUser(current)
    } catch (err) {
      if (version.current !== requestVersion) return
      if (isUnauthorized(err)) { localStorage.removeItem(TOKEN_KEY); setUser(null) }
      else setError(errorMessage(err))
    } finally { if (version.current === requestVersion) setLoading(false) }
  }
  useEffect(() => { void restore(); return () => { version.current++ } }, [])
  async function login(data: Credentials) {
    const session = await authService.login(data)
    version.current++
    localStorage.setItem(TOKEN_KEY, session.token)
    setUser(session.user)
    setError('')
    setLoading(false)
  }
  function logout() {
    version.current++
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
    setError('')
    setLoading(false)
  }
  return <AuthContext.Provider value={{ user, loading, error, login, logout, restore }}>{children}</AuthContext.Provider>
}
// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider bulunamadı.')
  return value
}
