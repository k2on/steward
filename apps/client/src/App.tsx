import { useQuery, useZero, ZeroProvider } from '@rocicorp/zero/react'
import Constants from 'expo-constants'
import { randomUUID } from 'expo-crypto'
import { useState } from 'react'
import { FlatList, Platform, Text, TextInput, View } from 'react-native'
import { mutators, queries, schema } from '@steward/zero'
import { kvStore } from './kv-store'

function defaultZeroURL() {
  // The deployed web app and zero-cache share a hostname.
  if (Platform.OS === 'web' && !__DEV__) return window.location.origin
  // In dev, zero-cache runs on the same machine as Metro, so reuse Metro's host.
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost'
  return `http://${host}:4848`
}

const cacheURL = process.env.EXPO_PUBLIC_ZERO_URL ?? defaultZeroURL()

export default function App() {
  return (
    <ZeroProvider {...{ cacheURL, schema, mutators, kvStore }}>
      <Tasks />
    </ZeroProvider>
  )
}

function Tasks() {
  const zero = useZero()
  const [tasks] = useQuery(queries.tasks())
  const [title, setTitle] = useState('')

  const add = () => {
    if (!title.trim()) return
    zero.mutate(mutators.addTask({ id: randomUUID(), title: title.trim() }))
    setTitle('')
  }

  return (
    <View style={{ flex: 1, padding: 24, paddingTop: 72 }}>
      <TextInput
        value={title}
        onChangeText={setTitle}
        onSubmitEditing={add}
        placeholder="New task"
        style={{ borderWidth: 1, padding: 12 }}
      />
      <FlatList
        data={tasks}
        keyExtractor={task => task.id}
        renderItem={({ item }) => (
          <Text
            style={{ paddingVertical: 12 }}
            onPress={() => zero.mutate(mutators.setDone({ id: item.id, done: !item.done }))}
          >
            {item.done ? '☑' : '☐'} {item.title}
          </Text>
        )}
      />
    </View>
  )
}
