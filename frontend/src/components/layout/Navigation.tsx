import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
export default function Navigation() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  return <nav aria-label="Ana menü">
    <NavLink to="/" end>Ana Sayfa</NavLink>
    <NavLink to="/events">Etkinlikler</NavLink>
    {loading ? <span role="status">Yükleniyor…</span> : user ? <>
      <NavLink to="/admin">Yönetim</NavLink>
      <span>{user.name}</span>
      <button type="button" onClick={() => { logout(); navigate('/') }}>Çıkış</button>
    </> : <><NavLink to="/login">Giriş</NavLink><NavLink to="/register">Kayıt</NavLink></>}
  </nav>
}
