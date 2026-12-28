import { defineMutator } from '@rocicorp/zero'
import type { LocalAuth } from './local'

// Better Auth's API, with every endpoint given one way to run:
//
//   remote      over Better Auth's own HTTP route. The only choice for anything
//               that sets a cookie, sends an email or handles a secret.
//   query       on the device, over the rows Zero has synced, or over the HTTP
//               route when they aren't enough.
//   optimistic  on the device at once, then again on the server, inside the Zero
//               mutation's transaction. The server's outcome always wins.
//   server      not callable by clients.
//
// Both sides run Better Auth's own code; see local.ts and server.ts.
export type Mode = 'remote' | 'query' | 'optimistic' | 'server'

/** Generated from the auth config: see endpointsOf. */
export type Endpoints = Record<string, { path: string | null; method: string }>

export type AuthApi = Record<string, { path: string | null; method: string; mode: Mode }>

/** What an optimistic call sends through Zero. */
export type AuthMutation = { body: Record<string, any>; activeOrganizationId?: string }

/** Gives each endpoint its mode. Leaving one out is a type error. */
export function defineAuthApi<E extends Endpoints>(
  endpoints: E,
  modes: Record<keyof E & string, Mode>,
): AuthApi {
  return Object.fromEntries(
    Object.entries(endpoints).map(([name, { path, method }]) => {
      const mode = modes[name]!
      if (mode === 'query' && method !== 'GET') throw new Error(`${name}: only a GET can be a query`)
      if (mode === 'optimistic' && method !== 'POST')
        throw new Error(`${name}: only a POST can be optimistic`)
      return [name, { path, method, mode }]
    }),
  )
}

/** The Zero mutators for the optimistic endpoints: put them under `auth`. */
export function authMutators(api: AuthApi, local: LocalAuth) {
  const names = Object.keys(api).filter(name => api[name]!.mode === 'optimistic')
  return Object.fromEntries(
    names.map(name => [
      name,
      defineMutator<AuthMutation>(async ({ tx, args, ctx }) => {
        // The server runs these itself (see authMutationRunner).
        if (tx.location === 'server') throw new Error(`${name} reached its prediction`)
        await local.predict(name, tx, args, ctx)
      }),
    ]),
  )
}
