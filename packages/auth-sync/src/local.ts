import { createBuilder, type Schema } from '@rocicorp/zero'
import type { BetterAuthOptions } from 'better-auth'
import { createAdapterFactory, type DBAdapter } from 'better-auth/adapters'
import { getEndpoints } from 'better-auth/api'
import { createInternalAdapter } from 'better-auth/db'
import { betterAuth } from 'better-auth/minimal'
import type { AuthMutation } from './api'

// Runs Better Auth's own endpoints on the device, with Zero's rows as their
// database. There is no secret, cookie or session here, and only what has synced.

type Where = { field: string; value: any; operator?: string; connector?: string }
type Run = (query: any) => Promise<any>
type User = { id: string; email: string; emailVerified: boolean }

export type LocalAuth = ReturnType<typeof localAuth>

/** The endpoint needs something that never leaves the server. */
class NotLocal extends Error {}
const notLocal = (what: string): never => {
  throw new NotLocal(`${what} is not on this device`)
}

export function localAuth({
  schema,
  options: { plugins },
  user,
}: {
  schema: Schema
  /** The parts of the server's options that decide what endpoints do. */
  options: Pick<BetterAuthOptions, 'plugins'>
  /** The signed-in user, from Zero's context. */
  user: (ctx: any) => User
}) {
  const zql: any = createBuilder(schema)
  const options: BetterAuthOptions = {
    plugins,
    baseURL: 'http://localhost',
    secret: 'there are no secrets on the device',
    logger: { disabled: true },
    telemetry: { enabled: false },
  }
  const context = betterAuth({
    ...options,
    database: zeroAdapter(schema, zql, () => notLocal('a database')),
  }).$context

  async function call(
    name: string,
    input: { body?: any; query?: any },
    ctx: any,
    activeOrganizationId: string | undefined,
    run: Run,
    mutate?: any,
  ) {
    const base = await context
    const adapter = zeroAdapter(schema, zql, run, mutate)(options)
    const { id, ...rest } = user(ctx)
    const local = {
      ...base,
      adapter,
      internalAdapter: createInternalAdapter(adapter, {
        options: base.options,
        logger: base.logger,
        hooks: [],
        generateId: base.generateId,
      } as any),
      session: {
        user: { id, ...rest },
        session: {
          userId: id,
          token: '',
          get activeOrganizationId() {
            return activeOrganizationId ?? notLocal('the active organization')
          },
        },
      },
      authCookies: new Proxy({}, { get: () => notLocal('a cookie') }),
    }
    const { api } = getEndpoints(local as any, base.options)
    return (api as any)[name]({ ...input, headers: new Headers() })
  }

  return {
    /** An endpoint's response, or undefined when only the server can give it. */
    async read(
      name: string,
      zero: { run: Run; context: any },
      query: object,
      activeOrganizationId?: string,
    ): Promise<unknown> {
      try {
        return await call(name, { query }, zero.context, activeOrganizationId, q => zero.run(q))
      } catch {
        // Including refusals: a row may only be missing here.
        return undefined
      }
    },

    /** Applies an endpoint's writes to the local rows, as far as they can be known. */
    async predict(name: string, tx: any, { body, activeOrganizationId }: AuthMutation, ctx: any) {
      try {
        await call(name, { body }, ctx, activeOrganizationId, q => tx.run(q), tx.mutate)
      } catch {
        // Refused, which the server gets to say, or done with what is here: what
        // follows a write is often a cookie. The writes so far are the prediction.
      }
    },
  }
}

const OPERATORS: Record<string, string> = {
  eq: '=',
  ne: '!=',
  lt: '<',
  lte: '<=',
  gt: '>',
  gte: '>=',
  in: 'IN',
  not_in: 'NOT IN',
}

/** A Better Auth database adapter over Zero's rows. */
function zeroAdapter(schema: Schema, zql: any, run: Run, mutate?: any): (o: any) => DBAdapter<any> {
  const columns = (model: string) =>
    (schema.tables[model] ?? notLocal(model)).columns as Record<string, { type: string }>

  // Zero has times as numbers; Better Auth's adapters may use ISO strings.
  const toZero = (model: string, field: string, value: any): any => {
    if (Array.isArray(value)) return value.map(v => toZero(model, field, v))
    const isTime = columns(model)[field]?.type === 'number' && typeof value === 'string'
    return isTime ? Date.parse(value) : value
  }
  const writable = (model: string, data: Record<string, any>) =>
    Object.fromEntries(
      Object.entries(data)
        .filter(([field]) => columns(model)[field])
        .map(([field, value]) => [field, toZero(model, field, value)]),
    )
  const select = (model: string, where: Where[] = []) => {
    let query = zql[columns(model) && model]
    for (const { field, value, operator = 'eq', connector } of where) {
      if (!columns(model)[field]) notLocal(`${model}.${field}`)
      if (connector === 'OR' && where.length > 1) notLocal('OR')
      const op = OPERATORS[operator] ?? notLocal(operator)
      query =
        value === null
          ? query.where(field, op === '=' ? 'IS' : 'IS NOT', null)
          : query.where(field, op, toZero(model, field, value))
    }
    return query
  }

  return createAdapterFactory({
    config: { adapterId: 'zero', supportsDates: false, supportsJSON: false, transaction: false },
    adapter: ({ schema: authSchema, getDefaultModelName }) => {
      const fromZero = (model: string, row: any) => {
        const { fields } = authSchema[getDefaultModelName(model)]!
        return Object.fromEntries(
          Object.entries(row).map(([field, value]) => [
            field,
            fields[field]?.type === 'date' && typeof value === 'number'
              ? new Date(value).toISOString()
              : value,
          ]),
        )
      }
      const find = async (model: string, where?: Where[]): Promise<any[]> =>
        run(select(model, where))
      const writes = (model: string) => mutate?.[model] ?? notLocal(`writing ${model}`)
      const updateAll = async (model: string, where: Where[], update: any) => {
        const rows = await find(model, where)
        const data = writable(model, update)
        for (const { id } of rows) await writes(model).update({ ...data, id })
        return rows.map(row => fromZero(model, { ...row, ...data }))
      }
      const deleteAll = async (model: string, where: Where[]) => {
        const rows = await find(model, where)
        for (const { id } of rows) await writes(model).delete({ id })
        return rows.length
      }
      return {
        create: async ({ model, data }) => {
          await writes(model).insert(writable(model, data))
          return data
        },
        findOne: async ({ model, where }) => {
          const [row] = await find(model, where)
          return row ? (fromZero(model, row) as any) : null
        },
        findMany: async ({ model, where, limit, sortBy, offset = 0 }) => {
          let query = select(model, where)
          if (sortBy) query = query.orderBy(sortBy.field, sortBy.direction)
          const rows: any[] = await run(query)
          return rows.slice(offset, limit ? offset + limit : undefined).map(row => fromZero(model, row)) as any
        },
        count: async ({ model, where }) => (await find(model, where)).length,
        update: async ({ model, where, update }) =>
          ((await updateAll(model, where, update))[0] as any) ?? null,
        updateMany: async ({ model, where, update }) =>
          (await updateAll(model, where, update)).length,
        delete: async ({ model, where }) => void (await deleteAll(model, where)),
        deleteMany: ({ model, where }) => deleteAll(model, where),
      }
    },
  }) as any
}
