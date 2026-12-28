import type { Zero } from '@rocicorp/zero'
import { authSyncFetch } from '@steward/auth-sync/client'
import { authApi, authOnDevice, authQueries, mutators } from '@steward/zero'
import { organizationClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'
import { authPlugin } from './auth-plugin'
import { serverURL } from '../lib/servers'

/** What auth calls run on while signed in. */
export const current: { zero?: Zero; organizationId?: string } = {}

/** Better Auth's client as it always is, except that some calls go through Zero. */
export const auth = createAuthClient({
  baseURL: serverURL,
  plugins: [organizationClient(), ...(authPlugin ? [authPlugin] : [])],
  fetchOptions: {
    customFetchImpl: authSyncFetch({
      api: authApi,
      local: authOnDevice,
      mutators: mutators.auth as any,
      loaded: zero => Promise.all(authQueries.map(query => zero.run(query, { type: 'complete' }))),
      zero: () => current.zero,
      activeOrganizationId: () => current.organizationId,
    }),
  },
})

/** On a phone, zero-cache is given the session's cookie as a token. */
export const authToken = async () =>
  authPlugin && (auth as unknown as { getCookie(): Promise<string> }).getCookie()
