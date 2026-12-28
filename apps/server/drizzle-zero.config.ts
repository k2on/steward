import { drizzleZeroConfig } from 'drizzle-zero'
import * as schema from './src/db/schema'
import { synced } from './src/db/synced'

export default drizzleZeroConfig(schema, { tables: synced })
