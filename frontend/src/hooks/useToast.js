import { useState, useCallback } from 'react'

let _id = 0

/**
 * useToast — returns [toasts, addToast, dismissToast]
 *
 * addToast({ message, type?: 'success'|'error'|'info', duration?: ms })
 */
export function useToast() {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback(({ message, type = 'info', duration = 3500 }) => {
    const id = ++_id
    setToasts((prev) => [...prev, { id, message, type, duration }])
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return [toasts, addToast, dismissToast]
}
