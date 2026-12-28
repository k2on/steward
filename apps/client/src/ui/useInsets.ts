import { Platform } from 'react-native'
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context'

/** The safe area without the keyboard, which Android adds to it a moment after it opens. */
export function useInsets() {
  const insets = useSafeAreaInsets()
  const bottom = initialWindowMetrics?.insets.bottom ?? insets.bottom
  return Platform.OS === 'android' ? { ...insets, bottom } : insets
}
