import type { Schema } from './schema.gen'

export { schema, zql } from './schema.gen'

/** Who is asking. The server takes it from the session, never from the client. */
export type Context = { userId: string; email: string; emailVerified: boolean }

declare module '@rocicorp/zero' {
  interface DefaultTypes {
    schema: Schema
    context: Context
  }
}
