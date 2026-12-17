import { onAuthStateChanged, signOut as fbSignOut, type User } from 'firebase/auth'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { getProfile } from '../lib/db'
import { auth } from '../lib/firebase'
import type { Profile } from '../lib/types'

interface AuthState {
  user: User | null
  profile: Profile | null
  loading: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (uid: string | undefined) => {
    setProfile(uid ? await getProfile(uid).catch(() => null) : null)
  }, [])

  useEffect(() => onAuthStateChanged(auth, async (u) => {
    setUser(u)
    await loadProfile(u?.uid)
    setLoading(false)
  }), [loadProfile])

  const value: AuthState = {
    user, profile, loading,
    refreshProfile: () => loadProfile(auth.currentUser?.uid),
    signOut: async () => { await fbSignOut(auth); setProfile(null) },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider')
  return ctx
}
