import { boolean, createBuilder, createSchema, string, table } from '@rocicorp/zero'

const task = table('task')
  .columns({ id: string(), title: string(), done: boolean() })
  .primaryKey('id')

export const schema = createSchema({ tables: [task] })
export const zql = createBuilder(schema)

declare module '@rocicorp/zero' {
  interface DefaultTypes {
    schema: typeof schema
  }
}
