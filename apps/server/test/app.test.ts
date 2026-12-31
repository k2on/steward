import { afterAll, beforeAll, expect, test } from 'bun:test'
import { endpointsOf } from '@steward/auth-sync/server'
import { authApi, filterFor, mutators, queries, type RecordInput } from '@steward/zero'
import { generateDrizzleJson, generateMigration } from 'drizzle-kit/api'
import { eq } from 'drizzle-orm'
import journal from '../migrations/meta/_journal.json'
import { migrateDatabase } from '../src/db'
import { publish } from '../src/db/publication'
import * as tables from '../src/db/schema'
import { building, floor, item, member, organization, part, record, room, roomOutline, wall } from '../src/db/schema'
import { addMember, type App, type Backend, type Person, signUp, startBackend, synced, until } from './harness'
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
    understand: async ({ kinds, places }) => ({
      kinds, places, work: null, dueBy: null, lastBefore: null, lastSince: null, missing: null, sort: 'name',
    }),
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
  expect(await db.$client`SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'task'`).toHaveLength(0)
  expect(await db.$client`SELECT 1 FROM pg_tables WHERE schemaname = 'steward'`).toHaveLength(0)
})

test('only what synced.ts lists reaches a device', async () => {
  const [me] = [await alice.zero.run(queries.me(), { type: 'complete' })]
  expect(Object.keys(me!).sort()).toEqual(['email', 'id', 'image', 'name'])

  const published = () => app.db.$client`SELECT tablename, attnames FROM pg_publication_tables
    WHERE pubname = 'steward_synced' ORDER BY 1`
  const before = await published()
  expect(before.map(t => t.tablename)).toEqual([
    'building', 'floor', 'item', 'member', 'organization', 'part', 'record', 'room', 'room_outline', 'user', 'wall',
  ])
  await publish(app.db)
  expect(await published()).toEqual(before)
})

test('requests without a session are refused', async () => {
  for (const path of ['/query', '/mutate'])
    expect((await fetch(app.apiURL + path, { method: 'POST', body: '{}' })).status).toBe(401)
  // And neither is there for the public to call.
  expect((await fetch(`${app.baseURL}/mutate`, { method: 'POST', body: '{}' })).status).toBe(404)
})

test("others' organizations can't be read", async () => {
  const organizationId = await homeOf(alice)
  const ids = async (person: Person) =>
    (await person.zero.run(queries.organizations(), { type: 'complete' })).map(o => o.id)
  expect(await ids(alice)).toContain(organizationId)
  expect(await ids(bob)).not.toContain(organizationId)
})

test('a building syncs to its organization alone', async () => {
  const square: [number, number][] = [[0, 0], [4000, 0], [4000, 4000], [0, 4000]]
  await app.db.insert(building).values({ id: 'b', organizationId: await homeOf(alice), name: 'Shed' })
  await app.db.insert(floor).values({ id: 'f', buildingId: 'b', name: 'Ground', elevation: 0, height: 2500 })
  await app.db.insert(wall).values({ id: 'w', floorId: 'f', x1: 0, y1: 0, x2: 4000, y2: 0, thickness: 200 })
  await app.db.insert(room).values({ id: 'r', buildingId: 'b', name: 'Tools' })
  await app.db.insert(roomOutline).values({ roomId: 'r', floorId: 'f', points: square })
  await app.db.insert(part).values({
    id: 'p', buildingId: 'b', name: 'Roof', elevation: 2500, height: 200, base: square,
  })

  const buildingsOf = (person: Person) => person.zero.run(queries.buildings(), { type: 'complete' })
  const shed = await until('the building', async () => {
    const [shed] = await buildingsOf(alice)
    return shed?.parts.length ? shed : undefined
  })
  expect(shed).toMatchObject({
    name: 'Shed',
    floors: [{ name: 'Ground', walls: [{ x2: 4000 }], outlines: [{ roomId: 'r', points: square }] }],
    rooms: [{ name: 'Tools' }],
    parts: [{ name: 'Roof', base: square }],
  })
  expect(await buildingsOf(bob)).toEqual([])
})

test('records are kept by the organization of the building alone', async () => {
  const place = { buildingId: 'b', floorId: 'f', roomId: 'r', wallId: 'w' }
  const painted = {
    id: 'one', place, type: 'painted', date: '2024-03', cost: 124000, supplier: 'Paint shop', note: '', details: { color: 'White' },
  }
  const save = async (person: Person, record: RecordInput) =>
    (await person.zero.mutate(mutators.record.save(record)).server).type
  const itemsOf = (person: Person) => person.zero.run(queries.items('b'), { type: 'complete' })
  await until('the building', async () => (await alice.zero.run(queries.buildings(), { type: 'complete' })).length)

  expect(await save(alice, painted)).toBe('success')
  expect(await save(alice, { ...painted, id: 'two', date: '2016', cost: null })).toBe('success')
  expect(await save(alice, { ...painted, date: '2024-04-02' })).toBe('success')
  const [wall] = await until('both', async () => {
    const items = await itemsOf(alice)
    return items[0]?.records.length === 2 && items
  }) as Awaited<ReturnType<typeof itemsOf>>
  expect(wall!.wallId).toBe('w')
  expect(wall!.records.map(r => [r.id, r.date])).toEqual([['one', '2024-04-02'], ['two', '2016']])

  // Bob sees none of it, and can neither add, change nor remove any.
  expect(await itemsOf(bob)).toEqual([])
  expect(await save(bob, { ...painted, id: 'three' })).toBe('error')
  expect(await save(bob, { ...painted, note: 'Bob was here' })).toBe('error')
  await bob.zero.mutate(mutators.record.remove({ id: 'one' })).server
  expect(await app.db.select().from(record).where(eq(record.id, 'one'))).toMatchObject([{ note: '' }])

  // Nor does nonsense get in, or a record move to another item.
  for (const date of ['2024-13', '2024-02-30', 'March', ''])
    expect(await save(alice, { ...painted, date })).toBe('error')
  expect(await save(alice, { ...painted, place: { ...place, wallId: null } })).toBe('error')
  expect(await save(alice, { ...painted, id: 'four', place: { ...place, wallId: 'none' } })).toBe('error')

  // The outside has a history too.
  const roof = { ...painted, id: 'roof', type: 'replaced', place: { buildingId: 'b', partId: 'p' } }
  expect(await save(alice, roof)).toBe('success')
  expect(await save(bob, { ...roof, id: 'five' })).toBe('error')
  expect(await save(alice, { ...roof, id: 'five', place: { buildingId: 'b', partId: 'none' } })).toBe('error')

  await alice.zero.mutate(mutators.record.remove({ id: 'one' })).server
  expect((await app.db.select().from(record)).map(r => r.id).sort()).toEqual(['roof', 'two'])
})

test('how long things last is up to the organization of the building', async () => {
  const set = async (person: Person, partId: string, lifeYears: number) =>
    (await person.zero.mutate(mutators.item.setLife({ place: { buildingId: 'b', partId }, lifeYears })).server).type
  expect(await set(alice, 'p', 20)).toBe('success')
  expect(await set(bob, 'p', 1)).toBe('error')
  expect(await set(alice, 'none', 20)).toBe('error')
  expect(await set(alice, 'p', 0)).toBe('error')
  expect(await app.db.select().from(item).where(eq(item.id, 'p'))).toMatchObject([{ lifeYears: 20 }])
})

test('searches in own words are for people who are signed in', async () => {
  const asked = { text: 'old roofs', today: '2026-01-31', kinds: ['Roof'], places: [] }
  const ask = (body: unknown, cookie = '') =>
    app.web(new Request(`${app.baseURL}/api/search`, { method: 'POST', headers: { cookie }, body: JSON.stringify(body) }))
  expect((await ask(asked)).status).toBe(401)
  expect((await ask({ ...asked, text: '' }, alice.cookies())).status).toBe(400)
  expect(await (await ask(asked, alice.cookies())).json()).toMatchObject({ kinds: ['Roof'] })

  // Only the names there are can come back.
  const { success } = filterFor(asked).safeParse({
    kinds: ['Boiler'], places: [], work: null, dueBy: null, lastBefore: null, lastSince: null, missing: null, sort: 'due',
  })
  expect(success).toBe(false)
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

test('an account always has an organization', async () => {
  const [carol, dave] = await Promise.all([signUp(app, 'carol'), signUp(app, 'dave')])
  expect(await organizationsOf(carol)).toHaveLength(1)
  expect(await carol.refreshActive()).toBe(await homeOf(carol))

  // Into Carol's team, and out of it each way there is, with no other to go to.
  const join = async () => {
    const team = await carol.client.organization.create({ name: 'Team', slug: crypto.randomUUID() })
    const organizationId = team.data!.id
    await addMember(app, organizationId, dave)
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
  await addMember(app, organizationId, bob)
  const view = bob.zero.materialize(queries.organizations())
  const has = () => view.data.some(o => o.id === organizationId)
  await until('bob to see the organization', has)
  await synced(app, alice)
  await alice.client.organization.removeMember({ organizationId, memberIdOrEmail: bob.email })
  await until('bob to lose the organization', () => !has())
  view.destroy()
})
