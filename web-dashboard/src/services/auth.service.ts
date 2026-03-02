import {
  signIn,
  signOut,
  getCurrentUser,
  fetchAuthSession,
  SignInInput,
  AuthTokens,
} from 'aws-amplify/auth'
import { CognitoUser } from '../types'

/**
 * Authentication Service
 * Handles AWS Cognito authentication using AWS Amplify
 * Uses sessionStorage for secure token storage (not localStorage)
 */

const TOKEN_KEY = 'codepartner_auth_token'
const USER_KEY = 'codepartner_user'
const TOKEN_EXPIRY_KEY = 'codepartner_token_expiry'

export class AuthService {
  /**
   * Authenticate user with email and password
   * @param email User email
   * @param password User password
   * @returns CognitoUser object with user details and token
   */
  static async login(email: string, password: string): Promise<CognitoUser> {
    try {
      const signInInput: SignInInput = {
        username: email,
        password,
      }

      const { isSignedIn } = await signIn(signInInput)

      if (!isSignedIn) {
        throw new Error('Authentication failed')
      }

      // Get current user details
      const currentUser = await getCurrentUser()

      // Get auth session with tokens
      const session = await fetchAuthSession()
      const tokens = session.tokens as AuthTokens

      if (!tokens?.idToken) {
        throw new Error('Failed to retrieve authentication tokens')
      }

      // Extract user attributes from ID token
      const idTokenPayload = tokens.idToken.payload
      const userId = idTokenPayload.sub as string
      const userEmail = idTokenPayload.email as string
      const preferredLanguage = (idTokenPayload['custom:preferredLanguage'] as string) || 'en'
      const skillLevel = (idTokenPayload['custom:skillLevel'] as string) || 'beginner'

      // Calculate token expiry (ID token expiration time)
      const tokenExpiry = (idTokenPayload.exp as number) * 1000 // Convert to milliseconds

      const cognitoUser: CognitoUser = {
        userId,
        email: userEmail,
        preferredLanguage,
        skillLevel,
        sessionToken: tokens.idToken.toString(),
        tokenExpiry,
      }

      // Store token and user info in sessionStorage (more secure than localStorage)
      this.storeAuthData(cognitoUser)

      return cognitoUser
    } catch (error: any) {
      console.error('Login error:', error)
      throw new Error(this.getErrorMessage(error))
    }
  }

  /**
   * Sign out the current user
   * Clears all authentication data from sessionStorage
   */
  static async logout(): Promise<void> {
    try {
      await signOut()
      this.clearAuthData()
    } catch (error: any) {
      console.error('Logout error:', error)
      // Clear local data even if signOut fails
      this.clearAuthData()
      throw new Error('Failed to logout')
    }
  }

  /**
   * Refresh the authentication token
   * @returns Updated CognitoUser with new token
   */
  static async refreshToken(): Promise<CognitoUser> {
    try {
      // Fetch fresh session (Amplify handles token refresh automatically)
      const session = await fetchAuthSession({ forceRefresh: true })
      const tokens = session.tokens as AuthTokens

      if (!tokens?.idToken) {
        throw new Error('Failed to refresh authentication token')
      }

      // Get current user
      const currentUser = await getCurrentUser()

      // Extract updated user info
      const idTokenPayload = tokens.idToken.payload
      const userId = idTokenPayload.sub as string
      const userEmail = idTokenPayload.email as string
      const preferredLanguage = (idTokenPayload['custom:preferredLanguage'] as string) || 'en'
      const skillLevel = (idTokenPayload['custom:skillLevel'] as string) || 'beginner'
      const tokenExpiry = (idTokenPayload.exp as number) * 1000

      const cognitoUser: CognitoUser = {
        userId,
        email: userEmail,
        preferredLanguage,
        skillLevel,
        sessionToken: tokens.idToken.toString(),
        tokenExpiry,
      }

      // Update stored auth data
      this.storeAuthData(cognitoUser)

      return cognitoUser
    } catch (error: any) {
      console.error('Token refresh error:', error)
      // If refresh fails, clear auth data and require re-login
      this.clearAuthData()
      throw new Error('Session expired. Please login again.')
    }
  }

  /**
   * Get the current authenticated user from sessionStorage
   * @returns CognitoUser if authenticated, null otherwise
   */
  static getCurrentUser(): CognitoUser | null {
    try {
      const userJson = sessionStorage.getItem(USER_KEY)
      const token = sessionStorage.getItem(TOKEN_KEY)
      const expiryStr = sessionStorage.getItem(TOKEN_EXPIRY_KEY)

      if (!userJson || !token || !expiryStr) {
        return null
      }

      const tokenExpiry = parseInt(expiryStr, 10)

      // Check if token is expired
      if (Date.now() >= tokenExpiry) {
        this.clearAuthData()
        return null
      }

      const user = JSON.parse(userJson) as CognitoUser
      return user
    } catch (error) {
      console.error('Error retrieving current user:', error)
      return null
    }
  }

  /**
   * Check if user is authenticated
   * @returns true if user has valid token, false otherwise
   */
  static isAuthenticated(): boolean {
    const user = this.getCurrentUser()
    return user !== null
  }

  /**
   * Get the current session token
   * @returns Session token string or null
   */
  static getSessionToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY)
  }

  /**
   * Check if token is expired or about to expire (within 5 minutes)
   * @returns true if token needs refresh
   */
  static isTokenExpired(): boolean {
    const expiryStr = sessionStorage.getItem(TOKEN_EXPIRY_KEY)
    if (!expiryStr) return true

    const tokenExpiry = parseInt(expiryStr, 10)
    const fiveMinutes = 5 * 60 * 1000

    // Return true if expired or expiring within 5 minutes
    return Date.now() >= tokenExpiry - fiveMinutes
  }

  /**
   * Store authentication data in sessionStorage
   * @param user CognitoUser object
   */
  private static storeAuthData(user: CognitoUser): void {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user))
    sessionStorage.setItem(TOKEN_KEY, user.sessionToken)
    sessionStorage.setItem(TOKEN_EXPIRY_KEY, user.tokenExpiry.toString())
  }

  /**
   * Clear all authentication data from sessionStorage
   */
  private static clearAuthData(): void {
    sessionStorage.removeItem(USER_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_EXPIRY_KEY)
  }

  /**
   * Convert Amplify error to user-friendly message
   * @param error Error object from Amplify
   * @returns User-friendly error message
   */
  private static getErrorMessage(error: any): string {
    if (error.name === 'UserNotFoundException') {
      return 'User not found. Please check your email address.'
    }
    if (error.name === 'NotAuthorizedException') {
      return 'Incorrect email or password. Please try again.'
    }
    if (error.name === 'UserNotConfirmedException') {
      return 'Please verify your email address before logging in.'
    }
    if (error.name === 'PasswordResetRequiredException') {
      return 'Password reset required. Please reset your password.'
    }
    if (error.name === 'TooManyRequestsException') {
      return 'Too many login attempts. Please try again later.'
    }
    if (error.name === 'NetworkError') {
      return 'Network error. Please check your internet connection.'
    }

    // Default error message
    return error.message || 'Authentication failed. Please try again.'
  }
}
