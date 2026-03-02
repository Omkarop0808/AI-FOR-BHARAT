# Authentication Context

This directory contains the AuthContext implementation for the Web Dashboard.

## Overview

The AuthContext provides authentication state and methods throughout the application using React Context API. It integrates with AWS Cognito through the AuthService and handles:

- User authentication state management
- Token expiry monitoring and automatic refresh
- Re-authentication prompts when tokens expire
- Secure session management

## Files

- **AuthContext.tsx**: Context provider component that manages authentication state
- **useAuth.ts** (in hooks/): Custom hook for accessing authentication context

## Usage

### 1. Wrap your application with AuthProvider

```tsx
import { AuthProvider } from './contexts/AuthContext'

function App() {
  return (
    <AuthProvider>
      <YourAppComponents />
    </AuthProvider>
  )
}
```

### 2. Use the useAuth hook in components

```tsx
import { useAuth } from './hooks/useAuth'

function MyComponent() {
  const { user, isAuthenticated, isLoading, login, logout, refreshToken } = useAuth()

  // Login
  const handleLogin = async () => {
    try {
      await login('user@example.com', 'password')
      console.log('Login successful')
    } catch (error) {
      console.error('Login failed:', error)
    }
  }

  // Logout
  const handleLogout = async () => {
    await logout()
  }

  // Check authentication
  if (isLoading) {
    return <div>Loading...</div>
  }

  if (!isAuthenticated) {
    return <button onClick={handleLogin}>Login</button>
  }

  return (
    <div>
      <p>Welcome, {user?.email}</p>
      <button onClick={handleLogout}>Logout</button>
    </div>
  )
}
```

## Features

### Automatic Token Refresh

The AuthContext automatically monitors token expiry and attempts to refresh tokens before they expire:

- Checks token expiry every minute
- Attempts automatic refresh when token is about to expire (within 5 minutes)
- Prompts user to re-authenticate if refresh fails

### Session Persistence

Authentication state persists across page refreshes using sessionStorage:

- User data and tokens stored securely in sessionStorage (not localStorage)
- Automatic restoration of authentication state on app initialization
- Automatic cleanup on logout

### Error Handling

The AuthContext provides comprehensive error handling:

- User-friendly error messages for authentication failures
- Automatic cleanup of invalid authentication state
- Console logging for debugging

## API Reference

### AuthContextType

```typescript
interface AuthContextType {
  user: CognitoUser | null              // Current authenticated user
  isAuthenticated: boolean              // Authentication status
  isLoading: boolean                    // Loading state during auth operations
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshToken: () => Promise<void>
}
```

### CognitoUser

```typescript
interface CognitoUser {
  userId: string                        // Cognito user ID (sub)
  email: string                         // User email
  preferredLanguage: string             // User's preferred language
  skillLevel: string                    // User's skill level
  sessionToken: string                  // JWT ID token
  tokenExpiry: number                   // Token expiry timestamp (ms)
}
```

## Requirements Validation

This implementation satisfies the following requirements:

- **Requirement 1.2**: Authenticate via AWS Cognito and grant access
- **Requirement 1.5**: Store session token securely (using sessionStorage)
- **Requirement 1.6**: Prompt user to re-authenticate when session token expires

## Security Considerations

1. **sessionStorage vs localStorage**: Uses sessionStorage for better security (cleared when tab closes)
2. **Token Expiry Monitoring**: Proactive token refresh prevents expired token usage
3. **Automatic Cleanup**: Invalid authentication state is automatically cleared
4. **No Sensitive Data Exposure**: Tokens are not exposed in component props or global scope

## Testing

See `examples/AuthExample.tsx` for a complete usage example that can be used for manual testing.

## Integration with Other Components

The AuthContext is designed to work seamlessly with:

- **ProtectedRoute**: Route wrapper that checks authentication before rendering
- **API Service**: Automatically includes authentication tokens in API requests
- **LoginPage**: Uses login method for user authentication
- **Navigation**: Uses logout method and authentication state for UI updates
