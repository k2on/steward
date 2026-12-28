import { afterAll, beforeAll, expect, test } from 'bun:test'
import { authApi } from '@steward/zero'
import { eq } from 'drizzle-orm'
import { invitation, member, organization, user } from '../src/db/schema'
import {
  type App,
  type Backend,
  localView,
  type Person,
  signUp,
  startBackend,
  synced,
  until,
} from './harness'

// Every step runs against two apps: one through Zero, one as stock Better Auth.
// Their answers and their databases have to stay the same.

type Side = { app: App; owner: Person; admin: Person; member: Person; org: string }
let backend: Backend
let zero: Side
let stock: Side

beforeAll(async () => {
  backend = await startBackend()
  const [zeroApp, stockApp] = await Promise.all([backend.start('zero'), backend.start('stock')])
  const { cacheURL } = await backend.startZero(zeroApp)
  const side = async (app: App, cacheURL?: string): Promise<Side> => {
    const people: Person[] = []
    for (const name of ['owner', 'admin', 'member']) people.push(await signUp(app, name, cacheURL))
    const [owner, admin, member] = people as [Person, Person, Person]
    return { app, owner, admin, member, org: (await owner.refreshActive())! }
  }
  ;[zero, stock] = await Promise.all([side(zeroApp, cacheURL), side(stockApp)])
}, 90_000)
afterAll(async () => {
  if (zero) await Promise.all([zero.owner, zero.admin, zero.member].map(p => p.zero.close()))
  await backend?.stop()
}, 20_000)

const settle = () =>
  Promise.all([zero.owner, zero.admin, zero.member].map(person => synced(zero.app, person)))

// Ids and times differ between the two; which is which must not.
const names = new Map<string, string>()
// Better Auth gives its lists no order, so neither has one here.
const normalize = (value: unknown): unknown =>
  JSON.parse(
    JSON.stringify(value ?? null, (_, v) => {
      if (Array.isArray(v))
        return v.map(item => JSON.stringify(normalize(item))).sort().map(item => JSON.parse(item))
      if (typeof v !== 'string') return v
      if (/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v)) return '<time>'
      return names.get(v) ?? (/^[A-Za-z0-9]{32}$/.test(v) || /^[0-9a-f-]{36}$/.test(v) ? '<id>' : v)
    }),
  )

async function dump({ app }: Side) {
  const [users, organizations, members, invitations] = await Promise.all([
    app.db.select().from(user),
    app.db.select().from(organization),
    app.db.select().from(member),
    app.db.select().from(invitation),
  ])
  const email = (id: string) => users.find(u => u.id === id)?.email
  const sort = (rows: unknown[]) => rows.map(row => JSON.stringify(normalize(row))).sort()
  return {
    users: sort(users),
    organizations: sort(organizations),
    members: sort(members.map(m => ({ ...m, userId: email(m.userId) }))),
    invitations: sort(invitations.map(i => ({ ...i, inviterId: email(i.inviterId) }))),
  }
}

type Who = 'owner' | 'admin' | 'member'
type Call = (client: Person['client'], side: Side) => Promise<{ data: unknown; error: unknown }>

/** The endpoints compared, and those of them that ran without the HTTP API. */
const compared = new Set<string>()
const onDevice = new Set<string>()

/** Runs `call` on both sides and compares; then whether Zero's prediction held. */
async function same(who: Who, call: Call, predicts?: boolean | 'wrongly') {
  for (const side of [zero, stock]) {
    names.set(side.org, '<org>')
    for (const m of await side.app.db.select().from(member)) names.set(m.id, `<member>`)
  }
  await settle()
  const before = await localView(zero[who])
  const gate = Promise.withResolvers<void>()
  if (predicts !== undefined) zero.app.gate.open = gate.promise
  zero[who].paths.length = stock[who].paths.length = 0
  const pending = call(zero[who].client, zero)
  let predicted = before
  if (predicts !== undefined) {
    const deadline = Date.now() + 150
    while (predicted === before && Date.now() < deadline) {
      await Bun.sleep(5)
      predicted = await localView(zero[who])
    }
    gate.resolve()
  }
  const viaZero = await pending
  const viaStock = await call(stock[who].client, stock)
  for (const path of stock[who].paths.splice(0)) {
    compared.add(path)
    if (!zero[who].paths.includes(path)) onDevice.add(path)
  }
  expect(normalize(viaZero)).toEqual(normalize(viaStock))
  expect(await dump(zero)).toEqual(await dump(stock))
  if (predicts !== undefined) expect(predicted !== before).toBe(!!predicts)
  await settle()
  if (predicts) {
    const now = await localView(zero[who])
    expect(now).toBe(predicts === 'wrongly' ? before : predicted)
  }
  return viaZero
}

const memberOf = async (side: Side, who: Who) =>
  (await side.app.db.select().from(member).where(eq(member.organizationId, side.org))).find(
    m => m.userId === side[who].ctx.userId,
  )!.id
const invitationTo = async (side: Side, email: string) =>
  (await side.app.db.select().from(invitation)).filter(
    i => i.email === email && i.status === 'pending',
  )[0]!.id

const invite = (email: string, role: 'member' | 'admin' | 'owner'): Call => (client, { org }) =>
  client.organization.inviteMember({ organizationId: org, email, role })
const rename = (name: string): Call => (client, { org }) =>
  client.organization.update({ organizationId: org, data: { name } })
const setRole = (whom: Who, role: 'member' | 'admin' | 'owner'): Call => async (client, side) =>
  client.organization.updateMemberRole({
    organizationId: side.org,
    memberId: await memberOf(side, whom),
    role,
  })
const remove = (whom: Who): Call => async (client, side) =>
  client.organization.removeMember({
    organizationId: side.org,
    memberIdOrEmail: await memberOf(side, whom),
  })
const full: Call = (client, { org }) =>
  client.organization.getFullOrganization({ query: { organizationId: org } })

test('through Zero, Better Auth behaves as it does without', async () => {
  // Joining
  await same('owner', invite('admin@example.com', 'admin'))
  await same('owner', invite('member@example.com', 'member'))
  await same('admin', client => client.organization.listUserInvitations())
  for (const who of ['admin', 'member'] as const)
    await same(who, async (client, side) =>
      client.organization.acceptInvitation({
        invitationId: await invitationTo(side, `${who}@example.com`),
      }),
    )

  // Reading
  for (const who of ['owner', 'admin', 'member'] as const) {
    await same(who, client => client.organization.list())
    await same(who, full)
    await same(who, (client, { org }) =>
      client.organization.listMembers({ query: { organizationId: org } }))
    await same(who, (client, { org }) =>
      client.organization.listInvitations({ query: { organizationId: org } }))
  }

  // The profile
  await same('member', client => client.updateUser({ name: 'New name' }), true)
  await same('member', client => client.updateUser({ image: 'https://example.com/a.png' }), true)
  await same('member', client => client.updateUser({} as never), false)

  // The organization
  await same('owner', rename('Renamed'), true)
  await same('admin', rename('Renamed again'), true)
  await same('member', rename('Not allowed'), false)
  const reslug: Call = (client, { org }) =>
    client.organization.update({ organizationId: org, data: { slug: 'steward' } })
  await same('owner', reslug, true)
  // Taken, by an organization that this device knows nothing of.
  await same('member', client => client.organization.create({ name: 'Mine', slug: 'mine' }))
  await same('owner', (client, { org }) =>
    client.organization.update({ organizationId: org, data: { slug: 'mine' } }), 'wrongly')

  // Roles
  await same('member', setRole('member', 'owner'), false)
  await same('admin', setRole('member', 'admin'), true)
  await same('admin', setRole('member', 'member'), true)
  await same('admin', setRole('member', 'owner'), false)
  await same('admin', setRole('owner', 'member'), false)
  await same('owner', setRole('owner', 'member'), false)
  await same('owner', setRole('member', 'nonsense' as never), false)

  // Invitations
  await same('admin', invite('someone@example.com', 'member'))
  await same('owner', invite('partner@example.com', 'owner'))
  await same('admin', full)
  await same('member', full)
  const cancel = (email: string): Call => async (client, side) =>
    client.organization.cancelInvitation({ invitationId: await invitationTo(side, email) })
  await same('member', cancel('someone@example.com'), false)
  await same('admin', cancel('someone@example.com'), true)

  // Leaving
  await same('member', remove('admin'), false)
  await same('admin', remove('owner'), false)
  await same('admin', remove('member'), true)
  await same('owner', invite('member@example.com', 'member'))
  await same('member', async (client, side) =>
    client.organization.rejectInvitation({
      invitationId: await invitationTo(side, 'member@example.com'),
    }), true)
  await same('member', full)
}, 120_000)

test('optimistic calls and queries never use the HTTP API', async () => {
  const paths: string[] = []
  const original = zero.app.auth.handler
  zero.app.auth.handler = (request: Request) => {
    paths.push(new URL(request.url).pathname)
    return original(request)
  }
  try {
    await settle()
    await zero.owner.client.organization.update({ organizationId: zero.org, data: { name: 'x' } })
    await zero.owner.client.organization.list()
    await full(zero.owner.client, zero)
    expect(paths).toEqual([])
    await zero.owner.client.organization.checkSlug({ slug: 'free' })
    expect(paths).toEqual(['/api/auth/organization/check-slug'])
  } finally {
    zero.app.auth.handler = original
  }
})

test('just the endpoints said to run on the device did', () => {
  const expected = Object.values(authApi)
    .filter(({ mode }) => mode === 'query' || mode === 'optimistic')
    .map(({ path }) => `/api/auth${path}`)
  expect([...onDevice].sort()).toEqual(expected.sort())
  expect(compared.size).toBeGreaterThan(onDevice.size)
})
