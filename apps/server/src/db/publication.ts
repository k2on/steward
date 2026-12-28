import { getTableColumns, getTableName } from 'drizzle-orm'
import type { Database } from '.'
import * as schema from './schema'
import { synced } from './synced'

export const PUBLICATION = 'steward_synced'

/**
 * Publishes what synced.ts lists to zero-cache, and nothing else. It has to
 * happen here: devices are sent every published column, in Zero's schema or not.
 */
export async function publish({ $client: sql }: Database) {
  const wanted = Object.entries(synced).map(([name, columns]) => {
    const table = schema[name as keyof typeof synced]
    const all = getTableColumns(table) as Record<string, { name: string }>
    return { table: getTableName(table), columns: Object.keys(columns).map(key => all[key]!.name) }
  })
  const current = await sql`
    SELECT tablename AS table, attnames AS columns FROM pg_publication_tables
    WHERE pubname = ${PUBLICATION} AND schemaname = 'public'`
  const describe = (tables: Iterable<any>) =>
    [...tables].map(t => `${t.table}(${[...t.columns].sort()})`).sort().join()
  if (describe(current) === describe(wanted)) return

  const tables = sql.unsafe(
    wanted.map(t => `TABLE public."${t.table}" (${t.columns.map(c => `"${c}"`)})`).join(', '),
  )
  const [exists] = await sql`SELECT 1 FROM pg_publication WHERE pubname = ${PUBLICATION}`
  if (exists) await sql`ALTER PUBLICATION ${sql(PUBLICATION)} SET ${tables}`
  else await sql`CREATE PUBLICATION ${sql(PUBLICATION)} FOR ${tables}`
}
