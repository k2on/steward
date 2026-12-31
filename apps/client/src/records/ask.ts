import type { Filter, Question } from '@steward/zero'
import { authToken } from '../auth/auth'
import { serverURL } from '../lib/servers'

/** Has the server turn a question into a filter; null if it isn't a search. */
export async function ask(question: Question): Promise<Filter | null> {
  const token = await authToken()
  const response = await fetch(`${serverURL}/api/search`, {
    method: 'POST',
    // Browsers send the session by themselves.
    ...(token ? {} : { credentials: 'include' }),
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify(question),
  })
  if (!response.ok) throw new Error(`The search answered ${response.status}`)
  return response.json()
}
