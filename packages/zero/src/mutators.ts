import { defineMutators } from '@rocicorp/zero'
import { authMutators } from '@steward/auth-sync'
import { authApi, authOnDevice } from './auth-api'

export const mutators = defineMutators({
  auth: authMutators(authApi, authOnDevice),
})
