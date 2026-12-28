import type { Zero } from '@rocicorp/zero'
import { ZeroProvider } from '@rocicorp/zero/react'
import { type Context, mutators, schema } from '@steward/zero'
import { useMemo } from 'react'
import { View } from 'react-native'
import { auth, authToken, current } from './auth'
import { Home } from './Home'
import { kvStore } from './kv-store'
import { zeroURL } from './servers'
import { SignIn } from './SignIn'

// Not inline: ZeroProvider starts over whenever this is another function.
const init = (zero: Zero) => {
  current.zero = zero
}

export default function App() {
  const { data, isPending } = auth.useSession()
  const { id: userId, email, emailVerified } = data?.user ?? {}
  // Zero starts over when this changes, so it has to stay the same object.
  const options = useMemo(() => {
    if (!userId || !email) return
    const context: Context = { userId, email, emailVerified: !!emailVerified }
    return { userID: userId, context, auth: authToken() }
  }, [userId, email, emailVerified])

  current.organizationId = data?.session.activeOrganizationId ?? undefined
  if (!options) current.zero = undefined

  return (
    <View style={{ flex: 1, padding: 24, paddingTop: 72 }}>
      {options ? (
        <ZeroProvider
          {...options}
          {...{ cacheURL: zeroURL, schema, mutators, kvStore }}
          init={init}
        >
          <Home activeOrganizationId={current.organizationId} />
        </ZeroProvider>
      ) : (
        !isPending && <SignIn />
      )}
    </View>
  )
}
