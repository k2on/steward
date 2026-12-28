import { expo } from '@better-auth/expo'
import type { DBAdapter } from '@better-auth/core/db/adapter'
import { organizationOptions } from '@steward/zero/auth-options'
import { type BetterAuthOptions, betterAuth } from 'better-auth'
import { createAuthMiddleware } from 'better-auth/api'
import { genericOAuth, organization } from 'better-auth/plugins'
import { ensureOrganization } from './organizations'
import { outboxPlugin, queueEmail } from './outbox'

export type AuthConfig = {
  /** Where people reach the app. */
  baseURL: string
  secret: string
  trustedOrigins?: string[]
  oidc?: { issuer: string; clientId: string; clientSecret: string }
  /** Email and password sign-in, for development and tests. */
  passwords?: boolean
}

// The tables and endpoints are generated from this (scripts/generate.ts), so
// nothing here may import them.
export function createAuth(database: BetterAuthOptions['database'], config: AuthConfig) {
  const adapter = async (): Promise<DBAdapter> =>
    (await auth.$context).adapter as unknown as DBAdapter

  const auth = betterAuth({
    baseURL: config.baseURL,
    secret: config.secret,
    trustedOrigins: ['steward://', ...(config.trustedOrigins ?? [])],
    database,
    telemetry: { enabled: false },
    // Counted by address, and behind a proxy that passes TLS through many people
    // share one. This only sends them on to the identity provider.
    rateLimit: { customRules: { '/sign-in/social': { window: 10, max: 60 } } },
    emailAndPassword: { enabled: config.passwords ?? false },

    plugins: [
      expo(),
      outboxPlugin,
      organization({
        ...organizationOptions,
        sendInvitationEmail: async ({ email, organization, inviter }) =>
          queueEmail(await adapter(), {
            recipient: email,
            subject: `Join ${organization.name} on Steward`,
            body: `${inviter.user.name} invited you to ${organization.name}. Sign in at ${config.baseURL} with this address to accept.`,
          }),
        // See ensureOrganization.
        organizationHooks: {
          afterRemoveMember: async ({ user }) => {
            await ensureOrganization(await adapter(), user.id)
          },
          beforeDeleteOrganization: async ({ organization }) => {
            const members = await (await adapter()).findMany<{ userId: string }>({
              model: 'member',
              where: [{ field: 'organizationId', value: organization.id }],
            })
            for (const { userId } of members)
              await ensureOrganization(await adapter(), userId, organization.id)
          },
        },
      }),
      ...(config.oidc
        ? [
            genericOAuth({
              config: [
                {
                  providerId: 'oidc',
                  discoveryUrl: `${config.oidc.issuer}/.well-known/openid-configuration`,
                  clientId: config.oidc.clientId,
                  clientSecret: config.oidc.clientSecret,
                  scopes: ['openid', 'profile', 'email'],
                  pkce: true,
                },
              ],
            }),
          ]
        : []),
    ],

    databaseHooks: {
      session: {
        create: {
          before: async session => ({
            data: {
              ...session,
              activeOrganizationId: await ensureOrganization(await adapter(), session.userId),
            },
          }),
        },
      },
    },
    hooks: {
      // The one way out of an organization that has no hook of its own.
      after: createAuthMiddleware(async ctx => {
        const left = ctx.context.returned as { userId?: string } | undefined
        if (ctx.path === '/organization/leave' && left?.userId)
          await ensureOrganization(await adapter(), left.userId)
      }),
    },
  })
  return auth
}
