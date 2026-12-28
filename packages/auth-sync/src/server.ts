import { STATUS_CODES } from 'node:http'
import { runWithTransaction } from '@better-auth/core/context'
import { ApplicationError } from '@rocicorp/zero'
import { isAPIError } from 'better-auth/api'
import type { AuthApi, AuthMutation, Endpoints } from './api'

type Auth = { api: Record<string, any>; options: any }

/** The endpoints `auth` really has, for defineAuthApi. */
export function endpointsOf(auth: { api: object }): Endpoints {
  return Object.fromEntries(
    Object.entries((auth as Auth).api).map(([name, { path, options }]) => [
      name,
      { path: path ?? null, method: [options?.method].flat()[0] ?? 'POST' },
    ]),
  )
}

type Options = {
  auth: { api: object; options: object }
  api: AuthApi
  /** A Better Auth database adapter that writes through the mutation's transaction. */
  adapter: (tx: any) => (options: any) => any
}

/**
 * Runs the endpoint behind an `auth.*` mutation inside that mutation's own
 * transaction, so its rows and Zero's record of it commit together or not at all.
 */
export function authMutationRunner({ auth, api, adapter }: Options) {
  const { api: endpoints, options } = auth as Auth
  return async (tx: any, name: string, args: AuthMutation, headers: Headers) => {
    if (api[name]?.mode !== 'optimistic') throw new ApplicationError(`auth.${name} is not a mutation`)
    try {
      const result = await runWithTransaction(adapter(tx)(options), () =>
        endpoints[name]({ body: args.body, headers }),
      )
      // As it would have gone over HTTP: dates as strings, nothing undefined.
      return JSON.parse(JSON.stringify(result ?? null))
    } catch (error) {
      if (!isAPIError(error)) throw error
      throw new ApplicationError(error.message, {
        details: {
          status: error.statusCode,
          statusText: STATUS_CODES[error.statusCode] ?? '',
          body: JSON.parse(JSON.stringify(error.body ?? null)),
        },
      })
    }
  }
}
