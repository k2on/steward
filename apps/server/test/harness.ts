import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Zero } from '@rocicorp/zero'
import { zeroDrizzle } from '@rocicorp/zero/server/adapters/drizzle'
import { authSyncFetch } from '@steward/auth-sync/client'
import { authApi, authOnDevice, authQueries, type Context, mutators, queries, schema } from '@steward/zero'
import { createAuthClient } from 'better-auth/client'
import { organizationClient } from 'better-auth/client/plugins'
import { createApp } from '../src/app'
import type { AuthConfig } from '../src/auth'
import { connect, migrateDatabase } from '../src/db'
import type { Understand } from '../src/search'
import { PUBLICATION, publish } from '../src/db/publication'

// A real Postgres and zero-cache, with the rights they have in production:
// Steward's role is no superuser.

const freePort = () => {
  const server = Bun.serve({ port: 0, fetch: () => new Response() })
  const { port } = server
  server.stop(true)
  return port!
}

export async function until<T>(what: string, check: () => Promise<T> | T, ms = 8_000): Promise<T> {
  let failure: unknown
  const deadline = Date.now() + ms
  for (;;) {
    const value = await Promise.resolve()
      .then(check)
      .catch(error => void (failure = error))
    if (value) return value
    if (Date.now() > deadline) throw new Error(`timed out: ${what}`, { cause: failure })
    await Bun.sleep(20)
  }
}

export async function startBackend() {
  const dir = mkdtempSync(join(tmpdir(), 'steward-'))
  const [pgPort, zeroPort] = [freePort(), 20_000 + Math.floor(Math.random() * 20_000)]
  const cleanup: (() => unknown)[] = [() => rmSync(dir, { recursive: true, force: true })]
  const stop = async () => {
    for (const step of cleanup.reverse()) await step()
  }
  const run = async (...cmd: string[]) => {
    const { exitCode, stderr } = Bun.spawnSync(cmd)
    if (exitCode) throw new Error(`${cmd[0]}: ${stderr}`)
  }

  await run('initdb', '-D', `${dir}/pg`, '-U', 'postgres', '--auth=trust', '--no-sync')
  const pg = Bun.spawn(
    // biome-ignore format: one flag each
    ['postgres', '-D', `${dir}/pg`, '-p', `${pgPort}`, '-k', '', '-c', 'wal_level=logical', '-c', 'fsync=off'],
    { stdout: 'ignore', stderr: Bun.file(`${dir}/pg.log`) },
  )
  cleanup.push(() => (pg.kill('SIGINT'), pg.exited))
  const url = (role: string, db: string) => `postgres://${role}@localhost:${pgPort}/${db}`
  await until('postgres', () => !Bun.spawnSync(['pg_isready', '-q', '-d', url('postgres', 'postgres')]).exitCode)
  const sql = (db: string, query: string) =>
    run('psql', url('postgres', db), '-q', '-v', 'ON_ERROR_STOP=1', '-c', query)
  await sql('postgres', 'CREATE ROLE steward LOGIN REPLICATION')

  const database = async (name: string) => {
    await sql('postgres', `CREATE DATABASE ${name} OWNER steward`)
    const db = connect(url('steward', name))
    cleanup.push(() => db.$client.end({ timeout: 1 }))
    return db
  }

  const start = async (name: string, config: Partial<AuthConfig & { understand: Understand }> = {}) => {
    const db = await database(name)
    await migrateDatabase(db, `${import.meta.dir}/../migrations`)
    await publish(db)
    const port = freePort()
    const baseURL = `http://localhost:${port}`
    const app = createApp(db, {
      baseURL,
      secret: 'only-for-tests-only-for-tests-only',
      passwords: true,
      ...config,
    })
    const web = Bun.serve({ port, fetch: app.web })
    // Mutations wait for this, for tests to see what a device has before any answer.
    const gate = { open: Promise.resolve() }
    const api = Bun.serve({
      port: 0,
      fetch: async request => {
        if (request.url.includes('/mutate')) await gate.open
        return app.api(request)
      },
    })
    cleanup.push(() => Promise.all([web.stop(true), api.stop(true)]))
    return { name, db, gate, baseURL, apiURL: `http://localhost:${api.port}`, ...app }
  }

  const startZero = async (app: Awaited<ReturnType<typeof start>>) => {
    const bin = join(import.meta.dir, '../node_modules/.bin')
    const zero = Bun.spawn([`${bin}/zero-cache`], {
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        NODE_ENV: 'production',
        DO_NOT_TRACK: '1',
        ZERO_ADMIN_PASSWORD: 'x',
        ZERO_APP_ID: 'steward',
        ZERO_APP_PUBLICATIONS: PUBLICATION,
        ZERO_UPSTREAM_DB: url('steward', app.name),
        ZERO_REPLICA_FILE: `${dir}/zero.db`,
        ZERO_PORT: `${zeroPort}`,
        ZERO_NUM_SYNC_WORKERS: '1',
        ZERO_QUERY_URL: `${app.apiURL}/query`,
        ZERO_MUTATE_URL: `${app.apiURL}/mutate`,
        ZERO_QUERY_FORWARD_COOKIES: 'true',
        ZERO_MUTATE_FORWARD_COOKIES: 'true',
      },
      stdout: Bun.file(`${dir}/zero.log`),
      stderr: Bun.file(`${dir}/zero.err`),
    })
    cleanup.push(async () => {
      zero.kill('SIGTERM')
      await Promise.race([zero.exited, Bun.sleep(5000)])
      zero.kill('SIGKILL')
    })
    const cacheURL = `http://localhost:${zeroPort}`
    await until('zero-cache', async () => (await fetch(cacheURL)).ok, 40_000)
    return { cacheURL, replica: `${dir}/zero.db` }
  }

  return { database, start, startZero, stop }
}

export type Backend = Awaited<ReturnType<typeof startBackend>>
export type App = Awaited<ReturnType<Backend['start']>>

/** Someone signed in to `app`: through Zero when given its cacheURL, else as stock Better Auth. */
export async function signUp(app: App, name: string, cacheURL?: string) {
  const jar = new Map<string, string>()
  const cookies = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
  const paths: string[] = []
  const jarFetch = async (input: any, init: RequestInit = {}) => {
    paths.push(new URL(input).pathname)
    const headers = new Headers(init.headers)
    headers.set('cookie', cookies())
    headers.set('origin', app.baseURL)
    const response = await fetch(input, { ...init, headers })
    for (const cookie of response.headers.getSetCookie()) {
      const [pair] = cookie.split(';')
      const at = pair!.indexOf('=')
      if (/max-age=0/i.test(cookie)) jar.delete(pair!.slice(0, at))
      else jar.set(pair!.slice(0, at), pair!.slice(at + 1))
    }
    return response
  }
  let zero: Zero | undefined
  let activeOrganizationId: string | undefined
  const client = createAuthClient({
    baseURL: app.baseURL,
    plugins: [organizationClient()],
    fetchOptions: {
      customFetchImpl: authSyncFetch({
        api: authApi,
        local: authOnDevice,
        loaded: zero => Promise.all(authQueries.map(q => zero.run(q, { type: 'complete' }))),
        mutators: mutators.auth as any,
        zero: () => zero,
        activeOrganizationId: () => activeOrganizationId,
        fetch: jarFetch as typeof fetch,
        settleMs: 0, // tests wait for rows to sync themselves
      }),
    },
  })

  const email = `${name}@example.com`
  const { data, error } = await client.signUp.email({ name, email, password: 'correct horse' })
  if (error) throw new Error(error.message)
  // As an OIDC provider would have vouched for it.
  await app.db.$client`UPDATE "user" SET email_verified = true WHERE id = ${data.user.id}`
  const ctx: Context = { userId: data.user.id, email, emailVerified: true }

  if (cacheURL)
    zero = new Zero({
      cacheURL,
      schema,
      mutators,
      userID: ctx.userId,
      context: ctx,
      auth: cookies(),
      kvStore: 'mem',
      logLevel: 'error',
    })

  const refreshActive = async () => {
    const session = await client.getSession()
    activeOrganizationId = session.data?.session.activeOrganizationId ?? undefined
    return activeOrganizationId
  }
  await refreshActive()
  return { name, email, ctx, client, cookies, refreshActive, paths, zero: zero! }
}
export type Person = Awaited<ReturnType<typeof signUp>>

export const addMember = (app: App, organizationId: string, { ctx }: Person, role: 'member' | 'admin' = 'member') =>
  app.auth.api.addMember({ body: { organizationId, userId: ctx.userId, role } })

const views = [queries.me(), queries.organizations()]

/** All of Better Auth's rows that `person` has on their device right now. */
export const localView = async ({ zero }: Person) =>
  JSON.stringify(await Promise.all(views.map(view => zero.run(view as any))))

/** Waits until that is what the database says they may see. */
export async function synced(app: App, person: Person) {
  const { zero, ctx } = person
  const database = zeroDrizzle(schema, app.db)
  let local: string, actual: string
  return until(`${person.name}'s rows to sync`, async () => {
    local = JSON.stringify(
      await Promise.all(views.map(view => zero.run(view as any, { type: 'complete' }))),
    )
    actual = JSON.stringify(
      await database.transaction((tx: any) =>
        Promise.all(
          [queries.me, queries.organizations].map(
            query => tx.run((query as any).fn({ ctx })),
          ),
        ),
      ),
    )
    if (canonical(local) === canonical(actual)) return local
    throw new Error(`here:   ${canonical(local)}\nserver: ${canonical(actual)}`)
  })
}

// The two sides leave absent values out differently, and order keys.
const canonical = (json: string) =>
  JSON.stringify(JSON.parse(json), (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value)
            .filter(([, v]) => v !== null && v !== undefined)
            .sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : value === undefined
        ? null
        : value,
  )
