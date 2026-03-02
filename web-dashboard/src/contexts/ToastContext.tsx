import { createContext, useContext, ReactNode } from 'react'
import { ToastContainer } from '../components/Toast'
import { useToast } from '../hooks/useToast'

interface ToastContextType {
  success: (message: string, duration?: number) => string
  error: (
    message: string,
    options?: {
      duration?: number
      action?: {
        label: string
        onClick: () => void
      }
    }
  ) => string
  warning: (message: string, duration?: number) => string
  info: (message: string, duration?: number) => string
  clearAll: () => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

interface ToastProviderProps {
  children: ReactNode
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center'
}

/**
 * ToastProvider component
 * Provides toast notification functionality throughout the app
 * 
 * Requirements: 14.1, 14.3, 14.5, 14.6
 */
export function ToastProvider({ children, position = 'top-right' }: ToastProviderProps) {
  const { messages, removeToast, success, error, warning, info, clearAll } = useToast()

  const contextValue: ToastContextType = {
    success,
    error,
    warning,
    info,
    clearAll,
  }

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer messages={messages} onClose={removeToast} position={position} />
    </ToastContext.Provider>
  )
}

/**
 * Custom hook to access toast functionality
 * Must be used within ToastProvider
 */
export function useToastContext(): ToastContextType {
  const context = useContext(ToastContext)
  if (context === undefined) {
    throw new Error('useToastContext must be used within a ToastProvider')
  }
  return context
}

export default ToastContext
