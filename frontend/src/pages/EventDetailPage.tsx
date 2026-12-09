import { useParams } from 'react-router-dom'
import EventDetail from '../components/events/EventDetail'
import { useEvent } from '../api/use-event'
export default function EventDetailPage() {
  const { id } = useParams()
  const { event, loading, error } = useEvent(id ?? '')
  if (loading) return <p role="status">Yükleniyor…</p>
  if (error) return <p role="alert">{error}</p>
  if (!event) return <p role="alert">Etkinlik bulunamadı.</p>
  return <><h2>{event.title}</h2><EventDetail event={event} /></>
}
