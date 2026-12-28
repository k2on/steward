import { useState } from 'react'
import { Platform, TextInput, View } from 'react-native'
import { auth } from './auth'
import { Button, report } from './ui'

const callbackURL = Platform.OS === 'web' ? window.location.origin : '/'

export function SignIn() {
  return (
    <View>
      {__DEV__ ? (
        <Password />
      ) : (
        <Button
          title="Sign in"
          onPress={() => report(auth.signIn.social({ provider: 'oidc', callbackURL }))}
        />
      )}
    </View>
  )
}

/** Only in dev, where the identity provider can't send people back to. */
function Password() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const field = { borderWidth: 1, padding: 12, marginBottom: 8 }
  return (
    <>
      <TextInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        style={field}
      />
      <TextInput
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={field}
      />
      <Button title="Sign in" onPress={() => report(auth.signIn.email({ email, password }))} />
      <Button
        title="Create account"
        onPress={() => report(auth.signUp.email({ email, password, name: email.split('@')[0]! }))}
      />
    </>
  )
}
