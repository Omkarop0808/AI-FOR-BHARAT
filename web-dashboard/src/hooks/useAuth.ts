import { useContext } from 'react'
import { AuthContext } from '../contexts/AuthContext'
import { AuthContextType } from '../types'

/**
 * useAuth Hook
 * Custom hook to access authentication state and methods
 * Must be used within an AuthProvider
 * 
 * @returns AuthContextType with user, isAuthenticated, isLoading, login, logout, refreshToken
 * @throws Error if used outside of AuthProvider
 * 
 * @example
 * ```tsx
 * const { user, isAuthenticated, login, logout } = useAuth()
 * 
 * // Login
 * await login('user@example.com', 'password')
 * 
 * // Logout
 * await logout()
 * 
 * // Check authentication
 * if (isAuthenticated) {
 *   console.log('User:', user)
 * }
 * ```
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  
  return context
}
