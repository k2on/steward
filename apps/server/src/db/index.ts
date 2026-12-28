import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import * as schema from './schema'

export type Database = ReturnType<typeof connect>

export const connect = (url: string) =>
  drizzle(
    postgres(url, {
      max: 10,
      onnotice: () => {},
      // By default a schema named after the role comes first, and zero-cache
      // makes one: its app and our role are both called steward.
      connection: { search_path: 'public' },
    }),
    { schema },
  )

export const migrateDatabase = (db: Database, migrationsFolder: string) =>
  migrate(db, { migrationsFolder })

/** Better Auth's adapter on the database or, for a Zero mutation, its transaction. */
export const authAdapter = (db: any) =>
  drizzleAdapter(db, { provider: 'pg', schema, transaction: true })
