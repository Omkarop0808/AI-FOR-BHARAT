import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastMessage {
  id: string
  type: ToastType
  message: string
  duration?: number
  action?: {
    label: string
    onClick: () => void
  }
}

interface ToastProps {
  message: ToastMessage
  onClose: (id: string) => void
}

/**
 * Individual Toast component
 * Displays a single toast notification with auto-dismiss and optional action button
 * 
 * Requirements: 14.1, 14.3, 14.5, 14.6
 */
function Toast({ message, onClose }: ToastProps) {
  const { t } = useTranslation()
  const [isExiting, setIsExiting] = useState(false)

  useEffect(() => {
    // Auto-dismiss for success messages after 3 seconds (Requirement 14.6)
    if (message.type === 'success' && message.duration !== 0) {
      const duration = message.duration || 3000
      const timer = setTimeout(() => {
        handleClose()
      }, duration)

      return () => clearTimeout(timer)
    }
  }, [message])

  const handleClose = () => {
    setIsExiting(true)
    setTimeout(() => {
      onClose(message.id)
    }, 300) // Match animation duration
  }

  const getIcon = () => {
    switch (message.type) {
      case 'success':
        return (
          <svg
            className="w-5 h-5 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        )
      case 'error':
        return (
          <svg
            className="w-5 h-5 text-red-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        )
      case 'warning':
        return (
          <svg
            className="w-5 h-5 text-yellow-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        )
      case 'info':
        return (
          <svg
            className="w-5 h-5 text-blue-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        )
    }
  }

  const getBackgroundColor = () => {
    switch (message.type) {
      case 'success':
        return 'bg-green-50 border-green-200'
      case 'error':
        return 'bg-red-50 border-red-200'
      case 'warning':
        return 'bg-yellow-50 border-yellow-200'
      case 'info':
        return 'bg-blue-50 border-blue-200'
    }
  }

  const getTextColor = () => {
    switch (message.type) {
      case 'success':
        return 'text-green-800'
      case 'error':
        return 'text-red-800'
      case 'warning':
        return 'text-yellow-800'
      case 'info':
        return 'text-blue-800'
    }
  }

  return (
    <div
      className={`
        ${getBackgroundColor()}
        ${isExiting ? 'animate-slide-out' : 'animate-slide-in'}
        border rounded-lg shadow-lg p-4 mb-3 max-w-md w-full
        transition-all duration-300
      `}
      role="alert"
      aria-live={message.type === 'error' ? 'assertive' : 'polite'}
    >
      <div className="flex items-start">
        <div className="flex-shrink-0">{getIcon()}</div>

        <div className="ml-3 flex-1">
          <p className={`text-sm font-medium ${getTextColor()}`}>
            {message.message}
          </p>

          {/* Action button for recoverable errors (Requirement 14.3) */}
          {message.action && (
            <button
              onClick={message.action.onClick}
              className={`
                mt-2 text-sm font-medium underline
                ${getTextColor()}
                hover:opacity-80 transition-opacity
              `}
            >
              {message.action.label}
            </button>
          )}
        </div>

        <button
          onClick={handleClose}
          className={`
            ml-3 flex-shrink-0 inline-flex
            ${getTextColor()}
            hover:opacity-80 transition-opacity
            focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
            rounded
          `}
          aria-label={t('common.close')}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}

/**
 * ToastContainer component
 * Manages multiple toast notifications
 */
interface ToastContainerProps {
  messages: ToastMessage[]
  onClose: (id: string) => void
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center'
}

export function ToastContainer({
  messages,
  onClose,
  position = 'top-right',
}: ToastContainerProps) {
  const getPositionClasses = () => {
    switch (position) {
      case 'top-right':
        return 'top-4 right-4'
      case 'top-left':
        return 'top-4 left-4'
      case 'bottom-right':
        return 'bottom-4 right-4'
      case 'bottom-left':
        return 'bottom-4 left-4'
      case 'top-center':
        return 'top-4 left-1/2 -translate-x-1/2'
      case 'bottom-center':
        return 'bottom-4 left-1/2 -translate-x-1/2'
    }
  }

  return (
    <div
      className={`fixed ${getPositionClasses()} z-50 pointer-events-none`}
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="pointer-events-auto">
        {messages.map((message) => (
          <Toast key={message.id} message={message} onClose={onClose} />
        ))}
      </div>
    </div>
  )
}

export default Toast
