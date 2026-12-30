import { Pressable, Text } from 'react-native'
import { keepsFocus } from './keepsFocus'
import { useTheme } from './theme'

export function Cross({ label, size, onPress }: { label: string; size: number; onPress: () => void }) {
  const { text, border } = useTheme()
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      {...keepsFocus}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: border,
      }}
    >
      <Text style={{ color: text, fontSize: size * 0.42 }}>✕</Text>
    </Pressable>
  )
}
