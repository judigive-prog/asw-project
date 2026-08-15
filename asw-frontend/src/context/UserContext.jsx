import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { DEMO_USERS } from '../config/users.js'
import { fetchApiUserId } from '../lib/profileApi.js'

const STORAGE_KEY = 'asw_active_user_id'

function loadStoredUserId() {
  try {
    const id = sessionStorage.getItem(STORAGE_KEY)
    if (id && DEMO_USERS.some((u) => u.id === id)) return id
  } catch {
    /* ignore */
  }
  return null
}

const UserContext = createContext(null)

export function UserProvider({ children }) {
  const [activeUserId, setActiveUserId] = useState(loadStoredUserId)
  const [apiUserId, setApiUserId] = useState(null)

  const activeUser = useMemo(
    () => DEMO_USERS.find((u) => u.id === activeUserId) ?? null,
    [activeUserId],
  )

  useEffect(() => {
    if (!activeUser?.apiKey || !activeUser.username) {
      setApiUserId(null)
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const id = await fetchApiUserId(activeUser.apiKey, activeUser.username)
        if (!cancelled) setApiUserId(id)
      } catch {
        if (!cancelled) setApiUserId(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [activeUser?.apiKey, activeUser?.username])

  const login = useCallback((userId) => {
    if (!DEMO_USERS.some((u) => u.id === userId)) return
    setActiveUserId(userId)
    try {
      sessionStorage.setItem(STORAGE_KEY, userId)
    } catch {
      /* ignore */
    }
  }, [])

  const logout = useCallback(() => {
    setActiveUserId(null)
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo(
    () => ({
      users: DEMO_USERS,
      activeUserId,
      activeUser,
      apiUserId,
      isAuthenticated: !!activeUser,
      login,
      logout,
    }),
    [activeUserId, activeUser, apiUserId, login, logout],
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) {
    throw new Error('useUser ha d\'estar dins de UserProvider')
  }
  return ctx
}
