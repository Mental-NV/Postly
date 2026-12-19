import { useEffect, useState } from 'react'
import { apiClient } from '../../shared/api/client'
import { isApiError } from '../../shared/api/errors'
import type { SessionResponse, SignupRequest } from '../../shared/api/contracts'
import { AuthContext } from './AuthContext'
import { subscribeToProfileIdentityUpdates } from '../../shared/profileIdentityEvents'

export function AuthProvider({
  children,
  initialSession,
}: {
  children: React.ReactNode
  initialSession?: SessionResponse | null
}): React.JSX.Element {
  const [session, setSession] = useState(initialSession)

  useEffect(() => {
    if (session !== undefined) return
    // A delayed session check must not overwrite a more recent login.
    let active = true
    void apiClient.get<SessionResponse>('/auth/session').then(
      (current) => { if (active) setSession(current) },
      () => { if (active) setSession(null) }
    )
    return () => { active = false }
  }, [session])

  useEffect(() => subscribeToProfileIdentityUpdates((identity) => {
    setSession((current) => current?.username === identity.username
      ? { ...current, ...identity }
      : current)
  }), [])

  async function signup(request: SignupRequest): Promise<void> {
    setSession(await apiClient.post<SessionResponse>('/auth/signup', request))
  }

  async function signin(username: string, password: string): Promise<void> {
    setSession(await apiClient.post<SessionResponse>('/auth/signin', { username, password }))
  }

  async function signout(): Promise<void> {
    try {
      await apiClient.post('/auth/signout')
    } catch (error) {
      if (!isApiError(error) || error.status !== 401) throw error
    }
    setSession(null)
  }

  return (
    <AuthContext.Provider
      value={{
        session: session ?? null,
        isLoading: session === undefined,
        isAuthenticated: session != null,
        signup,
        signin,
        signout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
