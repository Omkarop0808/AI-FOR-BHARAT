import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { AuthService } from '../services/auth.service'
import { AuthContextType, CognitoUser } from '../types'

/**
 * AuthContext
 * Provides authentication state and methods throughout the application
 * Handles token expiry and automatic re-authentication prompts
 */

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<CognitoUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  /**
   * Check for existing authentication on mount
   */
  useEffect(() => {
    const initAuth = async () => {
      try {
        const currentUser = AuthService.getCurrentUser()
        
        if (currentUser) {
          // Check if token is expired or about to expire
          if (AuthService.isTokenExpired()) {
            // Attempt to refresh token
            try {
              const refreshedUser = await AuthService.refreshToken()
              setUser(refreshedUser)
              setIsAuthenticated(true)
            } catch (error) {
              // Token refresh failed, clear auth state
              setUser(null)
              setIsAuthenticated(false)
            }
          } else {
            // Token is still valid
            setUser(currentUser)
            setIsAuthenticated(true)
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error)
        setUser(null)
        setIsAuthenticated(false)
      } finally {
        setIsLoading(false)
      }
    }

    initAuth()
  }, [])

  /**
   * Set up token expiry monitoring
   * Check token expiry every minute and prompt for re-authentication if needed
   */
  useEffect(() => {
    if (!isAuthenticated || !user) return

    const checkTokenExpiry = async () => {
      if (AuthService.isTokenExpired()) {
        try {
          // Attempt automatic token refresh
          const refreshedUser = await AuthService.refreshToken()
          setUser(refreshedUser)
        } catch (error) {
          // Token refresh failed, prompt user to re-authenticate
          console.error('Token refresh failed:', error)
          setUser(null)
          setIsAuthenticated(false)
          
          // Log session expiry - UI will redirect to login
          console.log('Session expired. User needs to login again.')
        }
      }
    }

    // Check token expiry every minute
    const intervalId = setInterval(checkTokenExpiry, 60 * 1000)

    return () => clearInterval(intervalId)
  }, [isAuthenticated, user])

  /**
   * Login user with email and password
   */
  const login = useCallback(async (email: string, password: string): Promise<void> => {
    setIsLoading(true)
    try {
      const cognitoUser = await AuthService.login(email, password)
      setUser(cognitoUser)
      setIsAuthenticated(true)
    } catch (error) {
      setUser(null)
      setIsAuthenticated(false)
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Sign up a new user
   */
  const signup = useCallback(async (fullName: string, email: string, password: string): Promise<void> => {
    setIsLoading(true)
    try {
      const cognitoUser = await AuthService.signup(fullName, email, password)
      setUser(cognitoUser)
      setIsAuthenticated(true)
    } catch (error) {
      setUser(null)
      setIsAuthenticated(false)
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Logout current user
   */
  const logout = useCallback(async (): Promise<void> => {
    setIsLoading(true)
    try {
      await AuthService.logout()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setUser(null)
      setIsAuthenticated(false)
      setIsLoading(false)
    }
  }, [])

  /**
   * Manually refresh authentication token
   */
  const refreshToken = useCallback(async (): Promise<void> => {
    try {
      const refreshedUser = await AuthService.refreshToken()
      setUser(refreshedUser)
      setIsAuthenticated(true)
    } catch (error) {
      setUser(null)
      setIsAuthenticated(false)
      throw error
    }
  }, [])

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    signup,
    logout,
    refreshToken,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
