import { readFileSync } from 'node:fs'
import { createApp } from './app'
import { connect, migrateDatabase } from './db'
import { publish } from './db/publication'
import { understandWith } from './search'

const env = (name: string) => {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}
const { API_PORT = '3000', WEB_PORT = '3001', WEB_DIR, OIDC_ISSUER } = process.env
// Set by scripts/env.sh alone: passwords, and calls from Expo's web server.
const dev = process.env.STEWARD_DEV === '1'

const db = connect(env('ZERO_UPSTREAM_DB'))
await migrateDatabase(db, process.env.MIGRATIONS_DIR ?? `${import.meta.dir}/../migrations`)
await publish(db)

if (OIDC_ISSUER) {
  // Better Auth would go on without it, and nobody could sign in. Stop instead:
  // systemd tries again.
  const { ok, status } = await fetch(`${OIDC_ISSUER}/.well-known/openid-configuration`)
  if (!ok) throw new Error(`${OIDC_ISSUER} answered ${status}`)
}

// Without it, there is no searching in one's own words.
const { CLAUDE_API_TOKEN, CLAUDE_API_TOKEN_FILE } = process.env
const claudeKey =
  CLAUDE_API_TOKEN ?? (CLAUDE_API_TOKEN_FILE && readFileSync(CLAUDE_API_TOKEN_FILE, 'utf8').trim())

const { api, web } = createApp(db, {
  baseURL: env('BASE_URL'),
  secret: process.env.AUTH_SECRET ?? readFileSync(env('AUTH_SECRET_FILE'), 'utf8').trim(),
  webDir: WEB_DIR,
  understand: claudeKey ? understandWith(claudeKey) : undefined,
  passwords: dev,
  trustedOrigins: dev ? ['http://*:8081', 'exp://**'] : [],
  oidc: OIDC_ISSUER
    ? {
        issuer: OIDC_ISSUER,
        clientId: env('OIDC_CLIENT_ID'),
        clientSecret: readFileSync(env('OIDC_CLIENT_SECRET_FILE'), 'utf8').trim(),
      }
    : undefined,
})

// Only zero-cache calls this, so it stays on loopback.
Bun.serve({ hostname: 'localhost', port: API_PORT, fetch: api })

// In dev the app is on Expo's port and, on a phone, another device.
Bun.serve({
  hostname: dev ? '::' : '127.0.0.1',
  port: WEB_PORT,
  fetch: dev ? withCors(web) : web,
})

function withCors(handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    const origin = request.headers.get('origin')
    const allowed = origin && new URL(origin).port === '8081'
    const response =
      request.method === 'OPTIONS' ? new Response(null, { status: 204 }) : await handler(request)
    if (allowed) {
      response.headers.set('access-control-allow-origin', origin)
      response.headers.set('access-control-allow-credentials', 'true')
      response.headers.set('access-control-allow-headers', 'content-type')
    }
    return response
  }
}
