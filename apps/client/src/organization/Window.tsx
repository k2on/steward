import type { ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import { useTheme } from '../ui/theme'

/**
 * What a page over the map is in: all of the screen, or a window in the middle if there is room.
 * iOS has its own.
 */
export function Window({ wide, onClose, children }: { wide: boolean; onClose: () => void; children: ReactNode }) {
  const { background } = useTheme()
  const floats = wide && Platform.OS !== 'ios'
  return (
    <View style={[styles.screen, floats && styles.around]}>
      {floats && <Pressable aria-label="Close" onPress={onClose} style={styles.dim} />}
      <View
        role="dialog"
        aria-modal
        style={[styles.screen, floats && styles.window, { backgroundColor: background }]}
      >
        {children}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  around: { padding: 32, alignItems: 'center', justifyContent: 'center' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: '#00000066' },
  window: { width: '100%', maxWidth: 960, maxHeight: 680, borderRadius: 20, overflow: 'hidden' },
})
