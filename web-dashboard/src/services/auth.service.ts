import { CognitoUser } from '../types'

// TODO: Replace mock auth with real Cognito API when backend auth is enabled
const TOKEN_KEY = 'codepartner_auth_token'
const USER_KEY = 'codepartner_user'
const TOKEN_EXPIRY_KEY = 'codepartner_token_expiry'
const USERS_KEY = 'codepartner_users'

interface StoredUser {
  userId: string
  email: string
  fullName: string
  password: string
  createdAt: string
}

export class AuthService {
  static async signup(fullName: string, email: string, password: string): Promise<CognitoUser> {
    // TODO: Replace with real Cognito signUp API
    const users = this.getStoredUsers()

    if (users.find(u => u.email === email)) {
      throw new Error('An account with this email already exists.')
    }

    const userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    const newUser: StoredUser = {
      userId,
      email,
      fullName,
      password: btoa(password), // Simple encoding, NOT secure - TODO: use proper hashing
      createdAt: new Date().toISOString(),
    }

    users.push(newUser)
    localStorage.setItem(USERS_KEY, JSON.stringify(users))

    const tokenExpiry = Date.now() + 24 * 60 * 60 * 1000 // 24 hours
    const cognitoUser: CognitoUser = {
      userId,
      email,
      fullName,
      preferredLanguage: 'en',
      skillLevel: 'beginner',
      sessionToken: 'mock_token_' + Date.now(),
      tokenExpiry,
    }

    this.storeAuthData(cognitoUser)
    return cognitoUser
  }

  static async login(email: string, password: string): Promise<CognitoUser> {
    // TODO: Replace with real Cognito signIn API
    const users = this.getStoredUsers()
    const user = users.find(u => u.email === email)

    if (!user || atob(user.password) !== password) {
      throw new Error('Invalid email or password. Please try again.')
    }

    const tokenExpiry = Date.now() + 24 * 60 * 60 * 1000
    const cognitoUser: CognitoUser = {
      userId: user.userId,
      email: user.email,
      fullName: user.fullName,
      preferredLanguage: 'en',
      skillLevel: 'beginner',
      sessionToken: 'mock_token_' + Date.now(),
      tokenExpiry,
    }

    this.storeAuthData(cognitoUser)
    return cognitoUser
  }

  static async logout(): Promise<void> {
    this.clearAuthData()
  }

  static async refreshToken(): Promise<CognitoUser> {
    const current = this.getCurrentUser()
    if (!current) {
      throw new Error('Session expired. Please login again.')
    }
    current.tokenExpiry = Date.now() + 24 * 60 * 60 * 1000
    current.sessionToken = 'mock_token_' + Date.now()
    this.storeAuthData(current)
    return current
  }

  static getCurrentUser(): CognitoUser | null {
    try {
      const userJson = localStorage.getItem(USER_KEY)
      const token = localStorage.getItem(TOKEN_KEY)
      const expiryStr = localStorage.getItem(TOKEN_EXPIRY_KEY)

      if (!userJson || !token || !expiryStr) return null

      const tokenExpiry = parseInt(expiryStr, 10)
      if (Date.now() >= tokenExpiry) {
        this.clearAuthData()
        return null
      }

      return JSON.parse(userJson) as CognitoUser
    } catch {
      return null
    }
  }

  static isAuthenticated(): boolean {
    return this.getCurrentUser() !== null
  }

  static getSessionToken(): string | null {
    return localStorage.getItem(TOKEN_KEY)
  }

  static isTokenExpired(): boolean {
    const expiryStr = localStorage.getItem(TOKEN_EXPIRY_KEY)
    if (!expiryStr) return true
    const tokenExpiry = parseInt(expiryStr, 10)
    return Date.now() >= tokenExpiry - 5 * 60 * 1000
  }

  private static storeAuthData(user: CognitoUser): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    localStorage.setItem(TOKEN_KEY, user.sessionToken)
    localStorage.setItem(TOKEN_EXPIRY_KEY, user.tokenExpiry.toString())
  }

  private static clearAuthData(): void {
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(TOKEN_EXPIRY_KEY)
  }

  private static getStoredUsers(): StoredUser[] {
    try {
      const data = localStorage.getItem(USERS_KEY)
      return data ? JSON.parse(data) : []
    } catch {
      return []
    }
  }
}
