import { ApplicationError, defineMutator, defineMutators, type Transaction } from '@rocicorp/zero'
import { authMutators } from '@steward/auth-sync'
import { z } from 'zod'
import { authApi, authOnDevice } from './auth-api'
import { type Context, zql } from './schema'

async function requireMember(tx: Transaction, ctx: Context, organizationId: string | undefined) {
  // The device may not have the membership yet; the server always knows.
  if (tx.location === 'client') return
  const member =
    organizationId &&
    (await tx.run(
      zql.member.where('organizationId', organizationId).where('userId', ctx.userId).one(),
    ))
  // The same answer whether it doesn't exist or isn't theirs.
  if (!member) throw new ApplicationError('Not found')
}

export const mutators = defineMutators({
  auth: authMutators(authApi, authOnDevice),

  addTask: defineMutator(
    z.object({ id: z.string(), organizationId: z.string(), title: z.string().min(1) }),
    async ({ args, ctx, tx }) => {
      await requireMember(tx, ctx, args.organizationId)
      await tx.mutate.task.insert({ ...args, done: false })
    },
  ),
  setDone: defineMutator(
    z.object({ id: z.string(), done: z.boolean() }),
    async ({ args, ctx, tx }) => {
      const task = await tx.run(zql.task.where('id', args.id).one())
      await requireMember(tx, ctx, task?.organizationId)
      await tx.mutate.task.update(args)
    },
  ),
})
