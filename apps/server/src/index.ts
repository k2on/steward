import { mustGetMutator, mustGetQuery } from '@rocicorp/zero'
import { handleMutateRequest, handleQueryRequest } from '@rocicorp/zero/server'
import { zeroPostgresJS } from '@rocicorp/zero/server/adapters/postgresjs'
import { mutators, queries, schema } from '@steward/zero'

const { API_PORT = '3000', WEB_PORT = '8080', WEB_DIR, ZERO_UPSTREAM_DB } = process.env

const dbProvider = zeroPostgresJS(schema, ZERO_UPSTREAM_DB!)

// No auth yet: every client can read and write everything.
const userID = null

// Only zero-cache calls this, so it stays on loopback.
Bun.serve({
  hostname: 'localhost',
  port: API_PORT,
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

// In production this also serves the built web app; in dev, Expo does.
if (WEB_DIR) {
  Bun.serve({
    hostname: '127.0.0.1',
    port: WEB_PORT,
    async fetch(request) {
      const { pathname } = new URL(request.url)
      const file = Bun.file(WEB_DIR + pathname)
      if (pathname !== '/' && (await file.exists())) return new Response(file)
      return new Response(Bun.file(`${WEB_DIR}/index.html`))
    },
  })
}
