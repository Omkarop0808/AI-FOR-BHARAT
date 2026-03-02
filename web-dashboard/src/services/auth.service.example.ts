/**
 * Example usage of AuthService
 * This file demonstrates how to use the authentication service
 * DO NOT import this file in production code - it's for reference only
 */

import { AuthService } from './auth.service'

// Example 1: Login
async function exampleLogin() {
  try {
    const user = await AuthService.login('user@example.com', 'SecurePassword123!')
    console.log('Login successful!')
    console.log('User ID:', user.userId)
    console.log('Email:', user.email)
    console.log('Preferred Language:', user.preferredLanguage)
    console.log('Skill Level:', user.skillLevel)
    console.log('Token expires at:', new Date(user.tokenExpiry))
  } catch (error: any) {
    console.error('Login failed:', error.message)
    // Error messages are user-friendly:
    // - "User not found. Please check your email address."
    // - "Incorrect email or password. Please try again."
    // - "Too many login attempts. Please try again later."
  }
}

// Example 2: Check authentication status
function exampleCheckAuth() {
  const isAuthenticated = AuthService.isAuthenticated()
  
  if (isAuthenticated) {
    const currentUser = AuthService.getCurrentUser()
    console.log('User is authenticated:', currentUser?.email)
    
    // Get token for API requests
    const token = AuthService.getSessionToken()
    console.log('Session token:', token)
  } else {
    console.log('User is not authenticated')
  }
}

// Example 3: Token refresh
async function exampleRefreshToken() {
  try {
    // Check if token needs refresh
    if (AuthService.isTokenExpired()) {
      console.log('Token is expired or expiring soon, refreshing...')
      const user = await AuthService.refreshToken()
      console.log('Token refreshed successfully')
      console.log('New token expires at:', new Date(user.tokenExpiry))
    } else {
      console.log('Token is still valid')
    }
  } catch (error: any) {
    console.error('Token refresh failed:', error.message)
    // User will need to login again
  }
}

// Example 4: Logout
async function exampleLogout() {
  try {
    await AuthService.logout()
    console.log('Logout successful')
    
    // Verify auth data is cleared
    const isAuth = AuthService.isAuthenticated()
    console.log('Is authenticated after logout:', isAuth) // Should be false
  } catch (error: any) {
    console.error('Logout failed:', error.message)
  }
}

// Example 5: Using with API requests
async function exampleApiRequest() {
  // Check authentication before making API request
  if (!AuthService.isAuthenticated()) {
    console.error('User not authenticated')
    return
  }

  // Check if token needs refresh
  if (AuthService.isTokenExpired()) {
    try {
      await AuthService.refreshToken()
    } catch (error) {
      console.error('Token refresh failed, redirecting to login...')
      return
    }
  }

  // Get token for API request
  const token = AuthService.getSessionToken()
  
  // Make API request with token
  try {
    const response = await fetch('https://api.example.com/sessions', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })
    
    if (response.status === 401) {
      // Token invalid, try refresh
      await AuthService.refreshToken()
      // Retry request with new token
    }
    
    const data = await response.json()
    console.log('API response:', data)
  } catch (error) {
    console.error('API request failed:', error)
  }
}

// Example 6: React component usage pattern
/*
import { useState, useEffect } from 'react'
import { AuthService } from './services/auth.service'

function LoginComponent() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const user = await AuthService.login(email, password)
      console.log('Login successful:', user)
      // Redirect to dashboard
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleLogin}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        required
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        required
      />
      {error && <div className="error">{error}</div>}
      <button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
    </form>
  )
}
*/

export {
  exampleLogin,
  exampleCheckAuth,
  exampleRefreshToken,
  exampleLogout,
  exampleApiRequest,
}
