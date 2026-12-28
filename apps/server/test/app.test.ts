import { afterAll, beforeAll, expect, test } from 'bun:test'
import { endpointsOf } from '@steward/auth-sync/server'
import { authApi, mutators, queries } from '@steward/zero'
import { generateDrizzleJson, generateMigration } from 'drizzle-kit/api'
import { eq } from 'drizzle-orm'
import journal from '../migrations/meta/_journal.json'
import { migrateDatabase } from '../src/db'
import { publish } from '../src/db/publication'
import * as tables from '../src/db/schema'
import { emailOutbox, member, organization, task } from '../src/db/schema'
import { deliverEmails } from '../src/deliver'
import { type App, type Backend, type Person, signUp, startBackend, synced, until } from './harness'
import { startIdentityProvider } from './identity-provider'

let backend: Backend
let app: App
let cacheURL: string
let alice: Person
let bob: Person
let provider: ReturnType<typeof startIdentityProvider>

beforeAll(async () => {
  provider = startIdentityProvider({ sub: 'k1', name: 'Kay', email: 'kay@example.com' })
  backend = await startBackend()
  app = await backend.start('steward', {
    oidc: { issuer: provider.issuer, clientId: 'steward', clientSecret: 'secret' },
  })
  cacheURL = (await backend.startZero(app)).cacheURL
  alice = await signUp(app, 'alice', cacheURL)
  bob = await signUp(app, 'bob', cacheURL)
}, 60_000)
afterAll(async () => {
  await Promise.all([alice?.zero.close(), bob?.zero.close()])
  await backend?.stop()
  provider?.stop()
}, 20_000)

const organizationsOf = async (person: Person) =>
  (await app.db.select().from(member).where(eq(member.userId, person.ctx.userId))).map(
    m => m.organizationId,
  )
const homeOf = async (person: Person) => (await organizationsOf(person))[0]!

test('what is generated is up to date', async () => {
  const actual = endpointsOf(app.auth)
  const known = Object.entries(authApi).map(([name, { path, method }]) => [name, { path, method }])
  expect(Object.fromEntries(known)).toEqual(actual)

  // Migrations are committed, so they can fall behind the tables.
  const { idx } = journal.entries.at(-1)!
  const snapshot = `${import.meta.dir}/../migrations/meta/${String(idx).padStart(4, '0')}_snapshot.json`
  const changes = await generateMigration(await Bun.file(snapshot).json(), generateDrizzleJson(tables))
  expect(changes).toEqual([])
})

test('tasks from before there were organizations are kept', async () => {
  const db = await backend.database('before')
  // zero-cache's schema has the name of our role; nothing of ours may end up there.
  await db.$client`CREATE SCHEMA steward`
  await db.$client.unsafe(
    "CREATE TABLE task (id text PRIMARY KEY, title text, done boolean); INSERT INTO task VALUES ('1', 'old', true)",
  )
  await migrateDatabase(db, `${import.meta.dir}/../migrations`)
  expect(await db.$client`SELECT * FROM auth.task_before_login`).toMatchObject([{ title: 'old', done: true }])
  expect(await db.select().from(task)).toEqual([])
  expect(await db.$client`SELECT 1 FROM pg_tables WHERE schemaname = 'steward'`).toHaveLength(0)
})

test('only what synced.ts lists reaches a device', async () => {
  const [me] = [await alice.zero.run(queries.me(), { type: 'complete' })]
  expect(Object.keys(me!).sort()).toEqual(['email', 'id', 'image', 'name'])

  const published = () => app.db.$client`SELECT tablename, attnames FROM pg_publication_tables
    WHERE pubname = 'steward_synced' AND schemaname = 'public' ORDER BY 1`
  const before = await published()
  expect(before.map(t => t.tablename)).toEqual(['invitation', 'member', 'organization', 'task', 'user'])
  await publish(app.db)
  expect(await published()).toEqual(before)
})

test('requests without a session are refused', async () => {
  for (const path of ['/query', '/mutate'])
    expect((await fetch(app.apiURL + path, { method: 'POST', body: '{}' })).status).toBe(401)
  // And neither is there for the public to call.
  expect((await fetch(`${app.baseURL}/mutate`, { method: 'POST', body: '{}' })).status).toBe(404)
})

test("others' tasks can be neither read nor changed", async () => {
  const organizationId = await homeOf(alice)
  const id = crypto.randomUUID()
  const add = alice.zero.mutate(mutators.addTask({ id, organizationId, title: 'private' }))
  expect((await add.server).type).toBe('success')

  const tasks = queries.tasks({ organizationId })
  expect(await alice.zero.run(tasks, { type: 'complete' })).toHaveLength(1)
  expect(await bob.zero.run(tasks, { type: 'complete' })).toEqual([])
  expect(JSON.stringify(await bob.zero.run(queries.organizations(), { type: 'complete' }))).not.toContain('alice')

  const attempts = [
    mutators.setDone({ id, done: true }),
    mutators.addTask({ id: crypto.randomUUID(), organizationId, title: 'planted' }),
  ]
  for (const attempt of attempts)
    expect((await bob.zero.mutate(attempt).server).type).toBe('error')
  const rows = await app.db.select().from(task).where(eq(task.organizationId, organizationId))
  expect(rows).toMatchObject([{ id, title: 'private', done: false }])
})

test('an endpoint and its Zero mutation roll back together', async () => {
  const id = await homeOf(alice)
  const before = await app.db.select().from(organization)
  // Bob's call is refused by Better Auth inside the transaction.
  const { error } = await bob.client.organization.update({ organizationId: id, data: { name: 'Bobs' } })
  expect(error).toMatchObject({ status: 400, code: 'USER_IS_NOT_A_MEMBER_OF_THE_ORGANIZATION' })
  expect(await app.db.select().from(organization)).toEqual(before)
  // His next one still goes through: the refused one was recorded, not retried.
  const renamed = await bob.client.updateUser({ name: 'Bob' })
  expect(renamed.data).toEqual({ status: true })
})

test('an email is sent once, and only if its invitation was made', async () => {
  const organizationId = await homeOf(alice)
  const invite = (role: 'member' | 'nonsense') =>
    alice.client.organization.inviteMember({ organizationId, email: 'new@example.com', role: role as 'member' })
  expect((await invite('nonsense')).error).toBeTruthy()
  expect(await app.db.select().from(emailOutbox)).toEqual([])
  expect((await invite('member')).error).toBeNull()

  const sent: string[] = []
  // A failure keeps it for the next run.
  await expect(deliverEmails(app.db, () => Promise.reject(new Error('down')))).rejects.toThrow()
  const deliver = () => deliverEmails(app.db, async email => void sent.push(email.recipient))
  await Promise.all([deliver(), deliver()])
  await deliver()
  expect(sent).toEqual(['new@example.com'])
})

test('an account always has an organization', async () => {
  const [carol, dave] = await Promise.all([signUp(app, 'carol'), signUp(app, 'dave')])
  expect(await organizationsOf(carol)).toHaveLength(1)
  expect(await carol.refreshActive()).toBe(await homeOf(carol))

  // Into Carol's team, and out of it each way there is, with no other to go to.
  const join = async () => {
    const team = await carol.client.organization.create({ name: 'Team', slug: crypto.randomUUID() })
    const organizationId = team.data!.id
    const { data } = await carol.client.organization.inviteMember({
      organizationId,
      email: dave.email,
      role: 'member',
    })
    const accepted = await dave.client.organization.acceptInvitation({ invitationId: data!.id })
    expect(accepted.error).toBeNull()
    await app.db.$client`DELETE FROM member WHERE user_id = ${dave.ctx.userId}
      AND organization_id <> ${organizationId}`
    expect(await organizationsOf(dave)).toEqual([organizationId])
    return organizationId
  }
  const expectOwn = async (team: string) => {
    const now = await organizationsOf(dave)
    expect(now).toHaveLength(1)
    expect(now).not.toContain(team)
  }

  let team = await join()
  expect((await dave.client.organization.leave({ organizationId: team })).error).toBeNull()
  await expectOwn(team)

  team = await join()
  const removed = await carol.client.organization.removeMember({
    organizationId: team,
    memberIdOrEmail: dave.email,
  })
  expect(removed.error).toBeNull()
  await expectOwn(team)

  team = await join()
  expect((await carol.client.organization.delete({ organizationId: team })).error).toBeNull()
  await expectOwn(team)
})

test('signing in with the identity provider', async () => {
  const jar: string[] = []
  const go = async (url: string, init: RequestInit = {}) => {
    const headers = { 'content-type': 'application/json', origin: app.baseURL, cookie: jar.join('; ') }
    const response = await fetch(url, { ...init, headers, redirect: 'manual' })
    jar.push(...response.headers.getSetCookie().map(c => c.split(';')[0]!))
    return response
  }
  const start = await go(`${app.baseURL}/api/auth/sign-in/social`, {
    method: 'POST',
    body: JSON.stringify({ provider: 'oidc', callbackURL: '/' }),
  })
  const { url } = (await start.json()) as { url: string }
  expect(new URL(url).searchParams.get('redirect_uri')).toBe(`${app.baseURL}/api/auth/callback/oidc`)
  const back = (await go(url)).headers.get('location')!
  const done = await go(back)
  expect(done.headers.get('location')).not.toContain('error')
  const session = await app.auth.api.getSession({ headers: new Headers({ cookie: jar.join('; ') }) })
  expect(session?.user).toMatchObject({ name: 'Kay', email: 'kay@example.com', emailVerified: true })
  expect(session?.session.activeOrganizationId).toBeString()
})

test("a removed member's device loses the organization", async () => {
  const organizationId = await homeOf(alice)
  const { data } = await alice.client.organization.inviteMember({
    organizationId,
    email: bob.email,
    role: 'member',
  })
  await bob.client.organization.acceptInvitation({ invitationId: data!.id })
  const tasks = queries.tasks({ organizationId })
  const view = bob.zero.materialize(tasks)
  await until('bob to see the task', () => view.data.length === 1)
  await synced(app, alice)
  await alice.client.organization.removeMember({ organizationId, memberIdOrEmail: bob.email })
  await until('bob to lose the task', () => view.data.length === 0)
  view.destroy()
})
