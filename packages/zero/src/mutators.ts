import { defineMutators } from '@rocicorp/zero'
import { authMutators } from '@steward/auth-sync'
import { authApi, authOnDevice } from './auth-api'
import { itemMutators, recordMutators } from './records'

export const mutators = defineMutators({
  auth: authMutators(authApi, authOnDevice),
  item: itemMutators,
  record: recordMutators,
})
