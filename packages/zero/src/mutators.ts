import { defineMutator, defineMutators } from '@rocicorp/zero'
import { z } from 'zod'

export const mutators = defineMutators({
  addTask: defineMutator(
    z.object({ id: z.string(), title: z.string() }),
    async ({ args, tx }) => {
      await tx.mutate.task.insert({ ...args, done: false })
    },
  ),
  setDone: defineMutator(
    z.object({ id: z.string(), done: z.boolean() }),
    async ({ args, tx }) => {
      await tx.mutate.task.update(args)
    },
  ),
})
