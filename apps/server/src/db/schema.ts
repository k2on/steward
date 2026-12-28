// After a change here or to the auth config: bun run db:generate

// Better Auth's own tables, as its generator writes them.
export * from './auth.gen'
