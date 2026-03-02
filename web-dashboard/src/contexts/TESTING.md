# AuthContext Testing Guide

This guide provides manual testing procedures for the AuthContext implementation.

## Prerequisites

1. Ensure AWS Amplify is configured with valid Cognito credentials in `.env`
2. Have valid test user credentials for the Cognito user pool

## Manual Testing Procedures

### Test 1: Initial Authentication State

**Objective**: Verify that the AuthContext initializes correctly

**Steps**:
1. Clear sessionStorage: `sessionStorage.clear()`
2. Refresh the application
3. Check that `isAuthenticated` is `false`
4. Check that `user` is `null`
5. Check that `isLoading` transitions from `true` to `false`

**Expected Result**: User is not authenticated on fresh load

### Test 2: Successful Login

**Objective**: Verify login with valid credentials (Requirement 1.2)

**Steps**:
1. Call `login('valid@email.com', 'validPassword')`
2. Wait for promise to resolve
3. Check that `isAuthenticated` is `true`
4. Check that `user` object contains:
   - `userId`
   - `email`
   - `preferredLanguage`
   - `skillLevel`
   - `sessionToken`
   - `tokenExpiry`
5. Verify sessionStorage contains:
   - `codepartner_auth_token`
   - `codepartner_user`
   - `codepartner_token_expiry`

**Expected Result**: User is authenticated and data is stored in sessionStorage

### Test 3: Failed Login with Invalid Credentials

**Objective**: Verify error handling for invalid credentials (Requirement 1.3)

**Steps**:
1. Call `login('invalid@email.com', 'wrongPassword')`
2. Wait for promise to reject
3. Check that error message is user-friendly (not raw error)
4. Check that `isAuthenticated` remains `false`
5. Check that `user` remains `null`

**Expected Result**: Login fails with descriptive error message

### Test 4: Logout Functionality

**Objective**: Verify logout clears authentication state (Requirement 1.7)

**Steps**:
1. Login with valid credentials
2. Verify `isAuthenticated` is `true`
3. Call `logout()`
4. Wait for promise to resolve
5. Check that `isAuthenticated` is `false`
6. Check that `user` is `null`
7. Verify sessionStorage is cleared:
   - `codepartner_auth_token` removed
   - `codepartner_user` removed
   - `codepartner_token_expiry` removed

**Expected Result**: User is logged out and all auth data is cleared

### Test 5: Session Persistence Across Page Refresh

**Objective**: Verify authentication persists across page refreshes (Requirement 1.5)

**Steps**:
1. Login with valid credentials
2. Verify `isAuthenticated` is `true`
3. Refresh the page (F5 or Ctrl+R)
4. Wait for AuthContext to initialize
5. Check that `isAuthenticated` is still `true`
6. Check that `user` object is restored with same data

**Expected Result**: User remains authenticated after page refresh

### Test 6: Token Expiry Detection

**Objective**: Verify expired tokens are detected and handled (Requirement 1.6)

**Steps**:
1. Login with valid credentials
2. Manually set token expiry to past time in sessionStorage:
   ```javascript
   sessionStorage.setItem('codepartner_token_expiry', '0')
   ```
3. Refresh the page
4. Check that `isAuthenticated` is `false`
5. Check that sessionStorage is cleared

**Expected Result**: Expired token is detected and user is logged out

### Test 7: Automatic Token Refresh

**Objective**: Verify automatic token refresh before expiry (Requirement 1.6)

**Steps**:
1. Login with valid credentials
2. Manually set token expiry to near-future time (within 5 minutes):
   ```javascript
   const nearFuture = Date.now() + (4 * 60 * 1000) // 4 minutes from now
   sessionStorage.setItem('codepartner_token_expiry', nearFuture.toString())
   ```
3. Wait for the 1-minute interval check to trigger
4. Verify that `refreshToken()` is called automatically
5. Check that new token is stored in sessionStorage
6. Check that `user` object is updated with new token

**Expected Result**: Token is automatically refreshed before expiry

### Test 8: Manual Token Refresh

**Objective**: Verify manual token refresh functionality

**Steps**:
1. Login with valid credentials
2. Note the current `sessionToken` value
3. Call `refreshToken()`
4. Wait for promise to resolve
5. Check that `sessionToken` has changed
6. Check that `tokenExpiry` is updated to future time
7. Verify sessionStorage is updated with new values

**Expected Result**: Token is manually refreshed successfully

### Test 9: Failed Token Refresh

**Objective**: Verify handling of failed token refresh (Requirement 1.6)

**Steps**:
1. Login with valid credentials
2. Manually corrupt the token in sessionStorage:
   ```javascript
   sessionStorage.setItem('codepartner_auth_token', 'invalid_token')
   ```
3. Call `refreshToken()`
4. Wait for promise to reject
5. Check that `isAuthenticated` is `false`
6. Check that `user` is `null`
7. Check that sessionStorage is cleared
8. Verify alert/prompt for re-authentication is shown

**Expected Result**: Failed refresh clears auth state and prompts re-authentication

### Test 10: useAuth Hook Error Handling

**Objective**: Verify useAuth throws error when used outside AuthProvider

**Steps**:
1. Create a component that uses `useAuth()` without wrapping in `AuthProvider`
2. Render the component
3. Check that error is thrown: "useAuth must be used within an AuthProvider"

**Expected Result**: Clear error message when hook is misused

## Automated Testing (Future)

Once Vitest is configured (Task 1.1), the following test cases should be implemented:

### Unit Tests

1. **AuthService Integration**
   - Mock AuthService methods
   - Test login, logout, refreshToken calls
   - Test error handling

2. **State Management**
   - Test state updates on login/logout
   - Test loading states
   - Test user object updates

3. **Token Expiry Logic**
   - Test token expiry detection
   - Test automatic refresh trigger
   - Test refresh interval cleanup

### Integration Tests

1. **Complete Authentication Flow**
   - Login → Verify State → Logout → Verify Cleared
   - Login → Refresh Page → Verify Persistence
   - Login → Token Expires → Verify Re-auth Prompt

2. **Error Scenarios**
   - Network errors during login
   - Invalid credentials
   - Token refresh failures

## Requirements Coverage

This implementation satisfies:

- ✅ **Requirement 1.2**: Authenticate via AWS Cognito and grant access
- ✅ **Requirement 1.5**: Store session token securely (sessionStorage)
- ✅ **Requirement 1.6**: Prompt user to re-authenticate when token expires

## Notes

- All tests should be performed with a valid AWS Cognito configuration
- Token expiry times are in milliseconds (Unix timestamp)
- The automatic refresh check runs every 60 seconds
- Tokens are considered "about to expire" when within 5 minutes of expiry
