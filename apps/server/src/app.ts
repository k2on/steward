import { mustGetMutator, mustGetQuery } from '@rocicorp/zero'
import { handleMutateRequest, handleQueryRequest } from '@rocicorp/zero/server'
import { zeroDrizzle } from '@rocicorp/zero/server/adapters/drizzle'
import { authMutationRunner } from '@steward/auth-sync/server'
import { authApi, type Context, mutators, queries, question, schema } from '@steward/zero'
import { type AuthConfig, createAuth } from './auth'
import { authAdapter, type Database } from './db'
import type { Understand } from './search'

/** The app's request handlers: `api` for zero-cache alone, `web` for everyone. */
export function createApp(db: Database, config: AuthConfig & { webDir?: string; understand?: Understand }) {
  const auth = createAuth(authAdapter(db), config)

  const dbProvider = zeroDrizzle(schema, db)
  const runAuthMutation = authMutationRunner({
    auth,
    api: authApi,
    adapter: tx => authAdapter(tx.dbTransaction.wrappedTransaction),
  })

  async function api(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (request.method !== 'POST') return new Response(null, { status: 405 })
    const headers = credentials(request.headers)
    const session = await auth.api.getSession({ headers })
    if (!session) return new Response('Sign in first', { status: 401 })
    const { id: userID, email, emailVerified } = session.user
    const ctx: Context = { userId: userID, email, emailVerified }

    if (pathname === '/query')
      return Response.json(
        await handleQueryRequest({
          handler: (name, args) => mustGetQuery(queries, name).fn({ args, ctx }),
          schema,
          request,
          userID,
        }),
      )
    if (pathname === '/mutate')
      return Response.json(
        await handleMutateRequest({
          dbProvider,
          handler: transact =>
            transact((tx, name, args) =>
              name.startsWith('auth.')
                ? runAuthMutation(tx, name.slice('auth.'.length), args as any, headers)
                : mustGetMutator(mutators, name).fn({ args, ctx, tx }),
            ),
          request,
          userID,
        }),
      )
    return new Response(null, { status: 404 })
  }

  /** Turns a question into a filter. */
  async function search(request: Request): Promise<Response> {
    if (request.method !== 'POST') return new Response(null, { status: 405 })
    if (!(await auth.api.getSession({ headers: credentials(request.headers) })))
      return new Response('Sign in first', { status: 401 })
    if (!config.understand) return new Response('No key for Claude', { status: 503 })
    const { data } = question.safeParse(await request.json().catch(() => undefined))
    if (!data) return new Response(null, { status: 400 })
    try {
      return Response.json(await config.understand(data))
    } catch (error) {
      console.error('search:', error)
      return new Response(null, { status: 502 })
    }
  }

  async function web(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/api/auth/')) return auth.handler(request)
    if (pathname === '/api/search') return search(request)
    if (!config.webDir) return new Response(null, { status: 404 })
    const file = Bun.file(config.webDir + pathname)
    if (pathname !== '/' && (await file.exists())) return new Response(file)
    return new Response(Bun.file(`${config.webDir}/index.html`))
  }

  return { auth, api, web }
}

// Browsers send zero-cache their cookies. The phone app has no cookie jar for
// it, so there the same cookies come as Zero's auth token.
function credentials(headers: Headers) {
  const token = headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1]
  return new Headers({ cookie: token ?? headers.get('cookie') ?? '' })
}
