import { getCurrentAdapter } from '@better-auth/core/context'
import type { DBAdapter } from '@better-auth/core/db/adapter'

export type Email = { recipient: string; subject: string; body: string }

/** Better Auth's knowledge of the table, so that its transactions can write to it. */
export const outboxPlugin = {
  id: 'email-outbox',
  schema: {
    emailOutbox: {
      fields: {
        recipient: { type: 'string', required: true },
        subject: { type: 'string', required: true },
        body: { type: 'string', required: true },
        sentAt: { type: 'date', required: false },
        createdAt: { type: 'date', required: true },
      },
    },
  },
} as const

/** Queues an email in the current transaction: rolled back, it was never sent. */
export async function queueEmail(fallback: DBAdapter, email: Email) {
  const adapter = await getCurrentAdapter(fallback)
  await adapter.create({ model: 'emailOutbox', data: { ...email, createdAt: new Date() } })
}
