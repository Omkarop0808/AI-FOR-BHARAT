import React from 'react'
import { AuthProvider } from '../contexts/AuthContext'
import { useAuth } from '../hooks/useAuth'

/**
 * Example component demonstrating AuthContext usage
 * This file serves as documentation and can be used for testing
 */

const AuthExampleContent: React.FC = () => {
  const { user, isAuthenticated, isLoading, login, logout, refreshToken } = useAuth()

  const handleLogin = async () => {
    try {
      await login('user@example.com', 'password123')
      console.log('Login successful')
    } catch (error) {
      console.error('Login failed:', error)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      console.log('Logout successful')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const handleRefreshToken = async () => {
    try {
      await refreshToken()
      console.log('Token refreshed successfully')
    } catch (error) {
      console.error('Token refresh failed:', error)
    }
  }

  if (isLoading) {
    return <div>Loading authentication...</div>
  }

  return (
    <div>
      <h1>Auth Example</h1>
      
      {isAuthenticated ? (
        <div>
          <h2>Authenticated User</h2>
          <p>User ID: {user?.userId}</p>
          <p>Email: {user?.email}</p>
          <p>Language: {user?.preferredLanguage}</p>
          <p>Skill Level: {user?.skillLevel}</p>
          <button onClick={handleLogout}>Logout</button>
          <button onClick={handleRefreshToken}>Refresh Token</button>
        </div>
      ) : (
        <div>
          <h2>Not Authenticated</h2>
          <button onClick={handleLogin}>Login</button>
        </div>
      )}
    </div>
  )
}

export const AuthExample: React.FC = () => {
  return (
    <AuthProvider>
      <AuthExampleContent />
    </AuthProvider>
  )
}
