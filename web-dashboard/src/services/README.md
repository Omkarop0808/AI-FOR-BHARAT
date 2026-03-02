# Services

## Authentication Service (`auth.service.ts`)

The authentication service handles user authentication with AWS Cognito using AWS Amplify.

### Features

- **Secure Token Storage**: Uses `sessionStorage` instead of `localStorage` for enhanced security
- **Automatic Token Refresh**: Detects token expiration and refreshes automatically
- **Error Handling**: Provides user-friendly error messages for common authentication errors
- **Shared Cognito Pool**: Uses the same Cognito user pool as the VS Code extension

### Usage

```typescript
import { AuthService } from './services/auth.service'

// Login
try {
  const user = await AuthService.login('user@example.com', 'password')
  console.log('Logged in:', user)
} catch (error) {
  console.error('Login failed:', error.message)
}

// Check authentication status
const isAuth = AuthService.isAuthenticated()

// Get current user
const currentUser = AuthService.getCurrentUser()

// Get session token for API requests
const token = AuthService.getSessionToken()

// Refresh token
try {
  const user = await AuthService.refreshToken()
  console.log('Token refreshed:', user)
} catch (error) {
  console.error('Token refresh failed:', error.message)
}

// Logout
await AuthService.logout()
```

### Security Features

1. **sessionStorage vs localStorage**: 
   - sessionStorage is cleared when the browser tab is closed
   - More secure for sensitive authentication data
   - Prevents token persistence across browser sessions

2. **Token Expiry Checking**:
   - Automatically checks if token is expired
   - Provides 5-minute warning before expiration
   - Clears data if token is expired

3. **Error Messages**:
   - User-friendly error messages
   - No sensitive information exposed
   - Specific handling for common Cognito errors

### Environment Variables

Required environment variables in `.env`:

```
VITE_AWS_REGION=ap-south-1
VITE_COGNITO_USER_POOL_ID=ap-south-1_y0R1BPGZY
VITE_COGNITO_CLIENT_ID=322ebmmg869816kt8rqcqcsosm
```

### Integration with VS Code Extension

The web dashboard shares the same Cognito user pool with the VS Code extension:
- Same user credentials work for both
- User attributes (preferredLanguage, skillLevel) are synchronized
- Authentication tokens are compatible with the backend API

### Token Management

The service stores three items in sessionStorage:
- `codepartner_user`: User profile information
- `codepartner_auth_token`: JWT ID token for API authentication
- `codepartner_token_expiry`: Token expiration timestamp

All items are cleared on logout or token expiration.
