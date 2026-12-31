import { Column, useNativeState } from '@expo/ui'
import { router, Stack } from 'expo-router'
import type { ReactNode } from 'react'
import { type ColorValue, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Window } from '../organization/Window'
import { isWide } from '../pane/layout'
import { report } from './controls'
import { Faint, Form, FormInput } from './Form'
import { useTheme } from './theme'
import { useInsets } from './useInsets'

export const close = () => router.dismissTo('/')

type Props = {
  title: string
  /** What is wrong with what was typed. */
  wrong?: string
  onSave: () => void
  /** Of Expo UI, in sections. */
  children: ReactNode
  /** Under the form. */
  below?: ReactNode
}

/** A form over the map, to save or to leave. */
export function FormWindow({ title, wrong, onSave, children, below }: Props) {
  const wide = isWide(useWindowDimensions().width)
  const { danger } = useTheme()
  return (
    <Window wide={wide} onClose={close}>
      <Header title={title} onSave={onSave} />
      {wrong && (
        <Text role="alert" style={[styles.wrong, { color: danger }]}>
          {wrong}
        </Text>
      )}
      <Form>{children}</Form>
      {below && <View style={styles.below}>{below}</View>}
    </Window>
  )
}

type Change = { server: Promise<{ type: string; error?: { message?: string } }> }

/** They are on this device at once; this is for if the server then refuses one. */
export const tell = (changes: Change[]) =>
  void report(
    Promise.all(changes.map(({ server }) => server)).then(results => {
      const refused = results.find(({ type }) => type === 'error')
      return { error: refused ? (refused.error ?? {}) : null }
    }),
  )

type LineProps = { label: string; placeholder: string; text: string; onChange: (text: string) => void }

/** A line to type in, under what it is called. */
export function Line({ label, placeholder, text, onChange }: LineProps) {
  const value = useNativeState(text)
  return (
    // The rows of the phones have room of their own.
    <Column spacing={2} style={Platform.OS === 'web' ? { width: '100%', paddingVertical: 8 } : undefined}>
      <Faint>{label}</Faint>
      <FormInput value={value} placeholder={placeholder} onChangeText={onChange} />
    </Column>
  )
}

/** That of the system on iOS. */
function Header({ title, onSave }: { title: string; onSave: () => void }) {
  const { text, link } = useTheme()
  const { top } = useInsets()
  const wide = isWide(useWindowDimensions().width)
  if (Platform.OS === 'ios')
    return (
      <Stack.Screen
        options={{
          title,
          headerShown: true,
          unstable_headerLeftItems: () => [{ type: 'button', label: 'Cancel', onPress: close }],
          unstable_headerRightItems: () => [{ type: 'button', label: 'Save', variant: 'done', onPress: onSave }],
        }}
      />
    )
  return (
    <View style={[styles.header, { paddingTop: wide ? 8 : top + 8 }]}>
      <Action title="Cancel" color={link} onPress={close} />
      <Text role="heading" style={{ color: text, fontSize: 17, fontWeight: '600' }}>
        {title}
      </Text>
      <Action title="Save" color={link} bold onPress={onSave} />
    </View>
  )
}

type ActionProps = { title: string; color: ColorValue; bold?: boolean; onPress: () => void }

const Action = ({ title, color, bold, onPress }: ActionProps) => (
  <Pressable role="button" onPress={onPress} style={styles.action}>
    <Text style={{ color, fontSize: 17, fontWeight: bold ? '600' : '400' }}>{title}</Text>
  </Pressable>
)

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8 },
  action: { minWidth: 80, paddingHorizontal: 16, paddingVertical: 10 },
  wrong: { paddingHorizontal: 20, paddingVertical: 8, fontSize: 15 },
  below: { alignItems: 'center', padding: 16 },
})
