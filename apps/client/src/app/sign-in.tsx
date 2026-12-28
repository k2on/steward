import { useState } from 'react'
import { Platform, View } from 'react-native'
import { auth } from '../auth/auth'
import { useTheme } from '../ui/theme'
import { Button, Field, report } from '../ui/controls'

const callbackURL = Platform.OS === 'web' ? window.location.origin : '/'

export default function SignIn() {
  const { background } = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: background }}>
      <View style={{ flex: 1, justifyContent: 'center', width: '100%', maxWidth: 400, alignSelf: 'center', padding: 24 }}>
        {__DEV__ ? (
          <Password />
        ) : (
          <Button
            title="Sign in"
            onPress={() => report(auth.signIn.social({ provider: 'oidc', callbackURL }))}
          />
        )}
      </View>
    </View>
  )
}

/** Only in dev, where the identity provider can't send people back to. */
function Password() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  return (
    <>
      <Field
        placeholder="Email"
        onChangeText={setEmail}
        autoCapitalize="none"
      />
      <Field
        placeholder="Password"
        onChangeText={setPassword}
        secureTextEntry
      />
      <Button title="Sign in" onPress={() => report(auth.signIn.email({ email, password }))} />
      <Button
        title="Create account"
        onPress={() => report(auth.signUp.email({ email, password, name: email.split('@')[0]! }))}
      />
    </>
  )
}
