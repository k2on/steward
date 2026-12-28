// What may leave the server: publication.ts publishes just this to zero-cache.
// Better Auth's tables that aren't listed are kept in a schema of their own
// besides (scripts/generate.ts).
// Who gets which rows is up to packages/zero/src/queries.ts.
export const synced = {
  user: { id: true, name: true, email: true, image: true },
  organization: { id: true, name: true, slug: true, logo: true, metadata: true, createdAt: true },
  member: { id: true, organizationId: true, userId: true, role: true, createdAt: true },
} as const
