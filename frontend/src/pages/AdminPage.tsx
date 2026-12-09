import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useEvents } from '../context/EventsContext'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../api/client'
import { apiToInputDate, formatDate } from '../utils/format-date'
export default function AdminPage() {
  const { events, loading, error, loadEvents, deleteEvent } = useEvents()
  const { user } = useAuth()
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)
  const pending = useRef(false)
  useEffect(() => { loadEvents() }, [loadEvents])
  async function handleDelete(id: string, title: string) {
    if (pending.current || !window.confirm(`"${title}" silinsin mi?`)) return
    pending.current = true
    setDeleting(id)
    setDeleteError('')
    try { await deleteEvent(id) } catch (err) { setDeleteError(errorMessage(err)) }
    finally { pending.current = false; setDeleting(null) }
  }
  return <>
    <h2>Etkinlik Yönetimi</h2>
    <p className="tum-etkinlikler"><Link to="/admin/new">+ Yeni etkinlik</Link></p>
    {deleteError && <p role="alert">{deleteError}</p>}
    {loading ? <p role="status">Yükleniyor…</p> : error ? <p role="alert">{error}</p> : events.length === 0 ? <p>Henüz etkinlik yok.</p> : (
      <table className="tablo">
        <thead><tr><th scope="col">Etkinlik</th><th scope="col">Tarih</th><th scope="col">Kategori</th><th scope="col">İşlemler</th></tr></thead>
        <tbody>{events.map((event) => <tr key={event._id}>
          <td data-baslik="Etkinlik"><Link to={`/events/${event._id}`}>{event.title}</Link></td>
          <td data-baslik="Tarih"><time dateTime={apiToInputDate(event.date)}>{formatDate(event.date)}</time></td>
          <td data-baslik="Kategori">{event.category}</td>
          <td className="islemler">{event.owner === user?._id && <>
            <Link className="buton" to={`/admin/${event._id}/edit`}>Düzenle</Link>
            <button className="buton-sil" type="button" disabled={deleting !== null} onClick={() => void handleDelete(event._id, event.title)}>{deleting === event._id ? 'Siliniyor…' : 'Sil'}</button>
          </>}</td>
        </tr>)}</tbody>
      </table>
    )}
  </>
}
