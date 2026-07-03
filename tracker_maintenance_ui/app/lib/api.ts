import { fetchAuthSession } from 'aws-amplify/auth'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const AUTH_STORAGE_KEY = 'tm_auth'
const isBrowser = typeof window !== 'undefined'

type ApiResponse<T> = {
  code?: number
  message?: string
  result: T
}

export type StoredAuth = {
  id: string
  username: string
  firstName?: string
  lastName?: string
  roles: string[]
  token: string
  authenticated: boolean
}

const extractRoleName = (role: unknown): string | null => {
  if (typeof role === 'string') return role
  if (role && typeof role === 'object' && 'name' in role) {
    const name = (role as { name?: unknown }).name
    return typeof name === 'string' ? name : null
  }
  return null
}

const normalizeRoles = (roles: unknown): string[] => {
  if (!Array.isArray(roles)) return []
  return roles.map(extractRoleName).filter((role): role is string => Boolean(role))
}

const normalizeStoredAuth = (auth: StoredAuth | Record<string, unknown>): StoredAuth => {
  const roles = normalizeRoles((auth as { roles?: unknown }).roles)
  return {
    id: String((auth as { id?: unknown }).id ?? ''),
    username: String((auth as { username?: unknown }).username ?? ''),
    firstName:
      typeof (auth as { firstName?: unknown }).firstName === 'string'
        ? ((auth as { firstName?: string }).firstName ?? undefined)
        : undefined,
    lastName:
      typeof (auth as { lastName?: unknown }).lastName === 'string'
        ? ((auth as { lastName?: string }).lastName ?? undefined)
        : undefined,
    roles,
    token: String((auth as { token?: unknown }).token ?? ''),
    authenticated: Boolean((auth as { authenticated?: unknown }).authenticated)
  }
}

export function getStoredAuth(): StoredAuth | null {
  if (!isBrowser) return null
  const raw = localStorage.getItem(AUTH_STORAGE_KEY)
  if (!raw) return null
  try {
    return normalizeStoredAuth(JSON.parse(raw) as Record<string, unknown>)
  } catch {
    return null
  }
}

export function saveStoredAuth(auth: StoredAuth) {
  if (!isBrowser) return
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(normalizeStoredAuth(auth)))
}

export function clearStoredAuth() {
  if (!isBrowser) return
  localStorage.removeItem(AUTH_STORAGE_KEY)
}

/**
 * ALWAYS gets the current valid token from Amplify's session.
 * Amplify handles expiry and refresh automatically.
 * Falls back to localStorage only if Amplify session is not available (e.g. SSR).
 */
async function getActiveToken(fallbackToken?: string): Promise<string | undefined> {
  try {
    const session = await fetchAuthSession()
    const cognitoToken = session.tokens?.idToken?.toString()
    if (cognitoToken) {
      // Keep localStorage in sync with the current Cognito token
      const stored = getStoredAuth()
      if (stored && stored.token !== cognitoToken) {
        saveStoredAuth({ ...stored, token: cognitoToken, authenticated: true })
      }
      return cognitoToken
    }
  } catch {
    // Amplify not configured or user not signed in — fall back to stored token
  }
  return fallbackToken ?? getStoredAuth()?.token
}

export async function authFetch(path: string, init?: RequestInit, token?: string): Promise<Response> {
  // Always try to get the live Cognito token first
  const activeToken = await getActiveToken(token)

  const doFetch = (bearer?: string) =>
    fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
        ...(init?.headers ?? {})
      }
    })

  const response = await doFetch(activeToken)

  // If we still get a 401, the session has truly expired — clear and redirect to login
  if (response.status === 401) {
    clearStoredAuth()
    if (isBrowser) {
      window.location.href = '/login'
    }
  }

  return response
}

export async function apiRequest<T>(path: string, init?: RequestInit, token?: string): Promise<T> {
  const response = await authFetch(
    path,
    {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {})
      }
    },
    token
  )

  if (!response.ok) {
    const text = await response.text()
    throw new Error(text || `Request failed with status ${response.status}`)
  }

  const data = (await response.json()) as ApiResponse<T>
  return data.result
}
