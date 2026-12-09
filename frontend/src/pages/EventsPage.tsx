import { useEffect, useState } from 'react'
import EventFilter from '../components/events/EventFilter'
import EventList from '../components/events/EventList'
import { useEvents } from '../context/EventsContext'
import { categories } from '../types/campus-event'
import type { Category } from '../types/campus-event'
export default function EventsPage() {
  const { events, loading, error, loadEvents } = useEvents()
  const [searchText, setSearchText] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  useEffect(() => { loadEvents({ search: searchText, category }) }, [searchText, category, loadEvents])
  return <>
    <h2>Tüm Etkinlikler</h2>
    <EventFilter searchText={searchText} category={category} categories={categories} onSearchChange={setSearchText} onCategoryChange={setCategory} />
    {loading ? <p role="status">Yükleniyor…</p> : error ? <p role="alert">{error}</p> : <>
      <p className="sonuc" role="status">{events.length} etkinlik listeleniyor.</p>
      <section className="etkinlik-listesi" aria-label="Etkinlikler"><EventList events={events} /></section>
    </>}
  </>
}
