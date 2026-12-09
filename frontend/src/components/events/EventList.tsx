
import type { CampusEvent } from '../../types/campus-event'
import EventCard from './EventCard'

interface EventListProps {
  events: CampusEvent[]
  emptyText?: string
}

function EventList({
  events,
  emptyText = 'Henüz etkinlik yok.'
}: EventListProps) {
  if (events.length === 0) {
    return <p className="sonuc">{emptyText}</p>
  }

  return (
    <div className="kartlar">
      {events.map((event) => (
        <EventCard
          key={event._id}
          event={event}
        />
      ))}
    </div>
  )
}

export default EventList
