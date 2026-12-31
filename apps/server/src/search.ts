import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { type Filter, filterFor, type Question } from '@steward/zero'
import { z } from 'zod'

/** Null for what isn't a search. */
export type Understand = (question: Question) => Promise<Filter | null>

const instructions = `You turn what someone types into the search box of a building maintenance app into a filter.
The app applies the filter to its own records, which you don't see.

- kinds: the kinds of things that are meant, also when they are called something else (an AC or HVAC unit is a rooftop unit if there are such). Empty for all kinds, as for "everything". Carpet and tiles are floors.
- places: the rooms or floors that they are in, if any are named. Empty for everywhere.
- work: "painted" or "replaced" if that is what it is about, else null. Walls are painted, all else is replaced.
- dueBy: the last day on which it may be due again. "In the next 5 years" is 5 years from today; "overdue" is today, and "soon" is 2 years from today.
- lastBefore, lastSince: when it was last painted or replaced: before that day, or on or after it.
- missing: "date" for things of which it isn't known when they were last painted or replaced ("without a replacement date", "never painted"), "life" for those without an expected life, else null. The other dates are null then.
- sort: "due" when it is about what has to be done, "last" when it is about what was done, else "name".

Dates are YYYY-MM-DD, or just YYYY when a year is named. Use null for what isn't asked for.
filter is null if this isn't a search for things in the building, or asks for what a filter can't say.`

/** Asks Claude, which gets the question and the names of things, and none of the records. */
export function understandWith(apiKey: string): Understand {
  const client = new Anthropic({ apiKey, timeout: 20_000, maxRetries: 1 })
  return async question => {
    const { text, ...known } = question
    const { stop_reason, parsed_output } = await client.messages.parse({
      model: 'claude-haiku-5-5',
      max_tokens: 4000,
      system: instructions,
      messages: [{ role: 'user', content: `${JSON.stringify(known)}\n\nThe search: ${text}` }],
      output_config: {
        effort: 'low',
        format: zodOutputFormat(z.object({ filter: filterFor(question).nullable() })),
      },
    })
    if (stop_reason !== 'end_turn' || !parsed_output) throw new Error(`No filter: ${stop_reason}`)
    return parsed_output.filter
  }
}
