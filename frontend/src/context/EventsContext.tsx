import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import * as eventService from '../api/event-service'
import type { EventQuery } from '../api/event-service'
import { errorMessage } from '../api/client'
import type { CampusEvent, EventFormData } from '../types/campus-event'
interface EventsContextValue {
  events: CampusEvent[]
  loading: boolean
  error: string
  loadEvents: (query?: EventQuery) => void
  revision: number
  addEvent: (data: EventFormData) => Promise<void>
  updateEvent: (id: string, data: EventFormData) => Promise<void>
  deleteEvent: (id: string) => Promise<void>
}
const EventsContext = createContext<EventsContextValue | null>(null)
export function EventsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<CampusEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const pending = useRef<AbortController | null>(null)
  const loadEvents = useCallback((query: EventQuery = {}) => {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    setLoading(true)
    setError('')
    eventService.getEvents(query, controller.signal).then((data) => {
      if (!controller.signal.aborted) setEvents(data)
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(errorMessage(err))
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
  }, [])
  useEffect(() => { loadEvents(); return () => pending.current?.abort() }, [loadEvents])
  function cancelRead() { pending.current?.abort(); setLoading(false); setError('') }
  async function addEvent(data: EventFormData) {
    const event = await eventService.createEvent(data)
    cancelRead()
    setEvents((current) => [...current, event])
    setRevision((value) => value + 1)
  }
  async function updateEvent(id: string, data: EventFormData) {
    const event = await eventService.updateEvent(id, data)
    cancelRead()
    setEvents((current) => current.map((item) => item._id === id ? event : item))
    setRevision((value) => value + 1)
  }
  async function deleteEvent(id: string) {
    await eventService.deleteEvent(id)
    cancelRead()
    setEvents((current) => current.filter((event) => event._id !== id))
    setRevision((value) => value + 1)
  }
  return <EventsContext.Provider value={{ events, loading, error, loadEvents, revision, addEvent, updateEvent, deleteEvent }}>{children}</EventsContext.Provider>
}
// oxlint-disable-next-line react/only-export-components
export function useEvents() {
  const value = useContext(EventsContext)
  if (!value) throw new Error('EventsProvider bulunamadı.')
  return value
}
