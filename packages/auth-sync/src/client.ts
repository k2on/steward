import type { AuthApi, AuthMutation } from './api'
import type { LocalAuth } from './local'

type Options = {
  api: AuthApi
  local: LocalAuth
  /** Better Auth's base path on the server. */
  basePath?: string
  /** The Zero client, or undefined while signed out: every call is then remote. */
  zero: () => any
  /** The `auth` mutators registered with that client. */
  mutators: Record<string, (args: AuthMutation) => any>
  /** Resolves once the server has answered for all the rows that queries read. */
  loaded: (zero: any) => Promise<unknown>
  activeOrganizationId?: () => string | undefined
  fetch?: typeof fetch
  /**
   * How long after a write over HTTP reads keep going there too, so that they
   * see it: its rows may not have synced yet.
   */
  settleMs?: number
}

/**
 * The fetch to give Better Auth's client (fetchOptions.customFetchImpl). All of
 * its methods, types and hooks stay as they are; only how a call travels differs.
 */
export function authSyncFetch(options: Options): typeof fetch {
  const { api, basePath = '/api/auth', mutators, settleMs = 2000 } = options
  const byPath = new Map(
    Object.entries(api).flatMap(([name, endpoint]) =>
      endpoint.mode === 'server' || !endpoint.path ? [] : [[endpoint.path, { name, endpoint }] as const],
    ),
  )
  let settled = 0

  const syncFetch = async (input: any, init?: RequestInit): Promise<Response> => {
    const request = () => (options.fetch ?? fetch)(input, init)
    const url = new URL(typeof input === 'string' ? input : (input.url ?? input.href), 'http://localhost')
    const method = (init?.method ?? 'GET').toUpperCase()
    const { name, endpoint } = byPath.get(url.pathname.slice(basePath.length)) ?? {}
    const zero = endpoint?.method === method ? options.zero() : undefined

    if (zero && name && endpoint?.mode === 'optimistic') {
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {}
      const activeOrganizationId = options.activeOrganizationId?.()
      const mutation = zero.mutate(mutators[name]!({ body, activeOrganizationId }))
      const result = await mutation.server
      if (result.type === 'success') return json(result.data ?? null, 200)
      const { status, statusText, body: error } = result.error.details ?? {}
      // Without a status it never reached the endpoint.
      return json(error ?? { message: result.error.message }, status ?? 500, statusText)
    }

    if (zero && endpoint?.mode === 'query' && Date.now() >= settled) {
      await options.loaded(zero)
      const data = await options.local.read(
        name!,
        zero,
        Object.fromEntries(url.searchParams),
        options.activeOrganizationId?.(),
      )
      if (data !== undefined) return json(data, 200)
    }

    const response = await request()
    if (method !== 'GET') settled = Date.now() + settleMs
    return response
  }
  return syncFetch as typeof fetch
}

function json(data: unknown, status: number, statusText = '') {
  return new Response(JSON.stringify(data), {
    status,
    statusText,
    headers: { 'content-type': 'application/json' },
  })
}
