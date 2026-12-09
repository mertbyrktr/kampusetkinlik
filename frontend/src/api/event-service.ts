import { api } from './client'
import type { CampusEvent, Category, EventFormData } from '../types/campus-event'
import { inputToApiDate } from '../utils/format-date'
export interface EventQuery { search?: string; category?: Category | '' }
function payload(data: EventFormData) {
  return { title: data.title.trim(), category: data.category, date: inputToApiDate(data.date),
    time: data.time, location: data.location.trim(), capacity: Number(data.capacity), description: data.description.trim() }
}
export async function getEvents(params: EventQuery = {}, signal?: AbortSignal) {
  return (await api.get<CampusEvent[]>('/events', { params, signal })).data
}
export async function getUpcomingEvents(signal?: AbortSignal) {
  return (await api.get<CampusEvent[]>('/events/upcoming', { signal })).data
}
export async function getEventById(id: string, signal?: AbortSignal) {
  return (await api.get<CampusEvent>(`/events/${encodeURIComponent(id)}`, { signal })).data
}
export async function createEvent(data: EventFormData) { return (await api.post<CampusEvent>('/events', payload(data))).data }
export async function updateEvent(id: string, data: EventFormData) {
  return (await api.patch<CampusEvent>(`/events/${encodeURIComponent(id)}`, payload(data))).data
}
export async function deleteEvent(id: string) { await api.delete(`/events/${encodeURIComponent(id)}`) }
