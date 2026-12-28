import { and, asc, eq, isNull } from 'drizzle-orm'
import type { Database } from './db'
import { emailOutbox } from './db/schema'
import type { Email } from './outbox'

// Nothing calls this yet: there is no mail server to send through. Until then
// invitations show up in the app of whoever they are for.

/** Sends what is queued, oldest first. A failure leaves it, and the rest, for the next run. */
export async function deliverEmails(db: Database, send: (email: Email) => Promise<void>) {
  for (;;) {
    const sent = await db.transaction(async tx => {
      const [email] = await tx
        .select()
        .from(emailOutbox)
        .where(isNull(emailOutbox.sentAt))
        .orderBy(asc(emailOutbox.createdAt))
        .limit(1)
        .for('update', { skipLocked: true })
      if (!email) return false
      await send(email)
      await tx
        .update(emailOutbox)
        .set({ sentAt: new Date() })
        .where(and(eq(emailOutbox.id, email.id), isNull(emailOutbox.sentAt)))
      return true
    })
    if (!sent) return
  }
}
