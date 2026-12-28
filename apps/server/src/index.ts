import { mustGetMutator, mustGetQuery } from '@rocicorp/zero'
import { handleMutateRequest, handleQueryRequest } from '@rocicorp/zero/server'
import { zeroPostgresJS } from '@rocicorp/zero/server/adapters/postgresjs'
import { mutators, queries, schema } from '@steward/zero'

const dbProvider = zeroPostgresJS(
  schema,
  process.env.ZERO_UPSTREAM_DB!,
)

// No auth yet: every client can read and write everything.
const userID = null

Bun.serve({
  hostname: 'localhost',
  port: 3000,
  routes: {
    '/query': {
      POST: async request =>
        Response.json(
          await handleQueryRequest({
            handler: (name, args) => mustGetQuery(queries, name).fn({ args }),
            schema,
            request,
            userID,
          }),
        ),
    },
    '/mutate': {
      POST: async request =>
        Response.json(
          await handleMutateRequest({
            dbProvider,
            handler: transact =>
              transact((tx, name, args) => mustGetMutator(mutators, name).fn({ args, tx })),
            request,
            userID,
          }),
        ),
    },
  },
})
