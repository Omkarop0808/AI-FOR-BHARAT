import { useState, useCallback } from 'react'
import { ToastMessage, ToastType } from '../components/Toast'

/**
 * Custom hook for managing toast notifications
 * Provides methods to show success, error, warning, and info toasts
 * 
 * Requirements: 14.1, 14.3, 14.5, 14.6
 */
export function useToast() {
  const [messages, setMessages] = useState<ToastMessage[]>([])

  const addToast = useCallback(
    (
      type: ToastType,
      message: string,
      options?: {
        duration?: number
        action?: {
          label: string
          onClick: () => void
        }
      }
    ) => {
      const id = `toast-${Date.now()}-${Math.random()}`
      const newMessage: ToastMessage = {
        id,
        type,
        message,
        duration: options?.duration,
        action: options?.action,
      }

      setMessages((prev) => [...prev, newMessage])

      return id
    },
    []
  )

  const removeToast = useCallback((id: string) => {
    setMessages((prev) => prev.filter((msg) => msg.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setMessages([])
  }, [])

  // Generic showToast(message, type) for backward-compatible usage
  const showToast = useCallback(
    (message: string, type: ToastType = 'info', options?: { duration?: number }) => {
      return addToast(type, message, options)
    },
    [addToast]
  )

  // Convenience methods for different toast types
  const success = useCallback(
    (message: string, duration?: number) => {
      return addToast('success', message, { duration })
    },
    [addToast]
  )

  const error = useCallback(
    (
      message: string,
      options?: {
        duration?: number
        action?: {
          label: string
          onClick: () => void
        }
      }
    ) => {
      return addToast('error', message, options)
    },
    [addToast]
  )

  const warning = useCallback(
    (message: string, duration?: number) => {
      return addToast('warning', message, { duration })
    },
    [addToast]
  )

  const info = useCallback(
    (message: string, duration?: number) => {
      return addToast('info', message, { duration })
    },
    [addToast]
  )

  return {
    messages,
    addToast,
    showToast,
    removeToast,
    clearAll,
    success,
    error,
    warning,
    info,
  }
}

export default useToast
