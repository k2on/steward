import { useQuery, useZero } from '@rocicorp/zero/react'
import { queries } from '@steward/zero'
import { router } from 'expo-router'
import { Image, StyleSheet, Text, View } from 'react-native'
import { auth } from './auth'
import { Menu } from '../ui/Menu'
import { useTheme } from '../ui/theme'
import { report } from '../ui/controls'

/** One's picture, which opens a menu. */
export function AccountMenu() {
  const zero = useZero()
  const [me] = useQuery(queries.me())

  const signOut = async () => {
    // What synced is this account's: leave none of it on the device.
    if (await report(auth.signOut())) await zero.delete()
  }

  return (
    <Menu
      label="Account"
      sections={[
        [
          { title: 'Organization', onPress: () => router.push('/organization') },
          { title: 'Sign out', danger: true, onPress: signOut },
        ],
      ]}
    >
      <Avatar name={me?.name} image={me?.image} />
    </Menu>
  )
}

/** The picture, over the initial for when there is none (or it doesn't load). */
function Avatar({ name, image }: { name?: string; image?: string | null }) {
  const { link, onLink } = useTheme()
  return (
    <View style={[styles.avatar, { backgroundColor: link }]}>
      <Text style={[styles.initial, { color: onLink }]}>{name?.[0]?.toUpperCase()}</Text>
      {image && <Image source={{ uri: image }} style={StyleSheet.absoluteFill} />}
    </View>
  )
}

const styles = StyleSheet.create({
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { fontSize: 18, fontWeight: '600' },
})
