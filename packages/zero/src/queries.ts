import { defineQueries, defineQuery } from '@rocicorp/zero'
import { zql } from './schema'

export const queries = defineQueries({
  tasks: defineQuery(() => zql.task.orderBy('title', 'asc')),
})
