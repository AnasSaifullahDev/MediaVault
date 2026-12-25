import { useEffect, useState } from 'react'

export const MOBILE_COLUMNS = [
  ['cover', 'Cover'], ['type', 'Type'], ['progress', 'Progress'], ['status', 'Status'],
  ['rating', 'Rating'], ['genre', 'Genre'], ['started', 'Start date'],
  ['finished', 'Finish date'], ['updated', 'Updated date'],
]
export const DEFAULT_MOBILE_COLUMNS = ['type', 'progress', 'status', 'rating']

export function useStoredPreference(key, fallback) {
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      return saved === null ? fallback : saved
    } catch { return fallback }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage may be unavailable. */ }
  }, [key, value])
  return [value, setValue]
}
