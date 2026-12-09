import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import EventList from '../components/events/EventList'
import { getUpcomingEvents } from '../api/event-service'
import { errorMessage } from '../api/client'
import { useEvents } from '../context/EventsContext'
import type { CampusEvent } from '../types/campus-event'
export default function HomePage() {
  const [events, setEvents] = useState<CampusEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { revision } = useEvents()
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    getUpcomingEvents(controller.signal).then((data) => { if (!controller.signal.aborted) setEvents(data) })
      .catch((err: unknown) => { if (!controller.signal.aborted) setError(errorMessage(err)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [revision])
  return <>
    <section className="etkinlik-listesi" data-limit="2" aria-labelledby="yaklasan-baslik">
      <h2 id="yaklasan-baslik">Yaklaşan 2 Etkinlik</h2>
      {loading ? <p role="status">Yükleniyor…</p> : error ? <p role="alert">{error}</p> : <EventList events={events.slice(0, 2)} />}
    </section>
    <p className="tum-etkinlikler"><Link to="/events">Tüm etkinlikleri gör</Link></p>
  </>
}
