import type { Context } from '@steward/zero'
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { auth, authToken, current } from './auth'

/** What Zero needs to know about the signed-in person. */
export type Session = {
  userID: string
  context: Context
  auth?: string
}

const SessionContext = createContext<{ session?: Session; organizationId?: string }>({})
export const useSession = () => useContext(SessionContext)

/** Renders nothing until it is known whether anyone is signed in. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const { data, isPending } = auth.useSession()
  const { id: userId, email, emailVerified } = data?.user ?? {}
  const sessionId = data?.session.id
  // Zero starts over when this changes, so it has to stay the same object.
  const [session, setSession] = useState<Session>()
  useEffect(() => {
    setSession(undefined)
    if (!sessionId || !userId || !email) return
    let stale = false
    authToken().then(auth => {
      const context = { userId, email, emailVerified: !!emailVerified }
      if (!stale) setSession({ userID: userId, context, auth })
    })
    return () => {
      stale = true
    }
  }, [sessionId, userId, email, emailVerified])

  const organizationId = data?.session.activeOrganizationId ?? undefined
  current.organizationId = organizationId
  if (!session) current.zero = undefined

  if (!session && (isPending || data)) return null
  return <SessionContext value={{ session, organizationId }}>{children}</SessionContext>
}
