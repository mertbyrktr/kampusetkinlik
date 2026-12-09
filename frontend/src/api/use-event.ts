import { useEffect, useState } from 'react'
import { getEventById } from './event-service'
import { errorMessage } from './client'
import type { CampusEvent } from '../types/campus-event'
export function useEvent(id: string) {
  const [state, setState] = useState<{ id: string; event: CampusEvent | null; loading: boolean; error: string }>({ id, event: null, loading: true, error: '' })
  useEffect(() => {
    const controller = new AbortController()
    setState({ id, event: null, loading: true, error: '' })
    getEventById(id, controller.signal).then((event) => {
      if (!controller.signal.aborted) setState({ id, event, loading: false, error: '' })
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setState({ id, event: null, loading: false, error: errorMessage(err) })
    })
    return () => controller.abort()
  }, [id])
  return state.id === id ? state : { id, event: null, loading: true, error: '' }
}
