'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  authApi,
  type MeUser,
  type AuthTokens,
} from './api'
import { ApiError, getAccessToken, getRefreshToken, clearAuthCookies } from '@/lib/api-client'
import type { LoginInput, RegisterInput, ChangePasswordInput } from './schemas'

interface SessionContextValue {
  user: MeUser | null
  isLoading: boolean
  isAuthenticated: boolean
  error: ApiError | null
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: (logoutAll?: boolean) => Promise<void>
  refresh: () => Promise<AuthTokens | null>
  changePassword: (input: ChangePasswordInput) => Promise<void>
  hasRole: (role: string) => boolean
  hasPermission: (permission: string) => boolean
}

const SessionContext = createContext<SessionContextValue | null>(null)

const SESSION_STORAGE_KEY = 'mdn_session_user_v1'

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used within SessionProvider')
  return ctx
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getAccessToken()))

  useEffect(() => {
    setHasToken(Boolean(getAccessToken()))
  }, [])

  const meQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        return await authApi.me()
      } catch (err) {
        if (err instanceof ApiError && err.isUnauthorized) {
          clearAuthCookies()
          setHasToken(false)
          return null
        }
        throw err
      }
    },
    enabled: hasToken,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: false,
  })

  const login = useCallback(
    async (input: LoginInput) => {
      const tokens = await authApi.login(input)
      setHasToken(true)
      queryClient.setQueryData(['auth', 'me'], null)
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      return tokens
    },
    [queryClient],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      const tokens = await authApi.register(input)
      setHasToken(true)
      queryClient.setQueryData(['auth', 'me'], null)
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      return tokens
    },
    [queryClient],
  )

  const logout = useCallback(
    async (logoutAll = false) => {
      const refreshToken = getRefreshToken()
      if (refreshToken) {
        try {
          await authApi.logout(refreshToken, logoutAll)
        } catch {
          clearAuthCookies()
        }
      } else {
        clearAuthCookies()
      }
      setHasToken(false)
      queryClient.setQueryData(['auth', 'me'], null)
      queryClient.clear()
    },
    [queryClient],
  )

  const refresh = useCallback(async (): Promise<AuthTokens | null> => {
    const refreshToken = getRefreshToken()
    if (!refreshToken) return null
    try {
      return await authApi.refresh(refreshToken)
    } catch {
      clearAuthCookies()
      setHasToken(false)
      return null
    }
  }, [])

  const changePassword = useCallback(
    async (input: ChangePasswordInput) => {
      await authApi.changePassword(input)
    },
    [],
  )

  const hasRole = useCallback(
    (role: string) => Boolean(meQuery.data?.roles?.includes(role)),
    [meQuery.data],
  )

  const hasPermission = useCallback(
    (permission: string) => {
      const perms = meQuery.data?.permissions ?? []
      if (perms.includes('*:*')) return true
      if (perms.includes(permission)) return true
      const [resource] = permission.split(':')
      if (resource && perms.includes(`${resource}:*`)) return true
      return false
    },
    [meQuery.data],
  )

  const value = useMemo<SessionContextValue>(
    () => ({
      user: meQuery.data ?? null,
      isLoading: meQuery.isLoading,
      isAuthenticated: Boolean(meQuery.data),
      error: meQuery.error instanceof ApiError ? meQuery.error : null,
      login,
      register,
      logout,
      refresh,
      changePassword,
      hasRole,
      hasPermission,
    }),
    [meQuery.data, meQuery.isLoading, meQuery.error, login, register, logout, refresh, changePassword, hasRole, hasPermission],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function persistSessionUser(user: MeUser | null): void {
  if (typeof window === 'undefined') return
  if (user) {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user))
  } else {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
  }
}
