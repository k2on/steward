import { Color } from 'expo-router'
import { type ColorValue, Platform, useColorScheme } from 'react-native'

// On web, the pages have the colours that Expo UI gives its forms there.
const light = {
  dark: false,
  background: '#f9fafb',
  text: '#000000',
  faint: '#6b6b6b',
  border: '#00000040',
  link: '#0066cc',
  onLink: '#ffffff',
  danger: '#d70015',
  /** Behind the one that is chosen in a list. */
  selected: '#0000000f',
  /** What floats over the pane. */
  menu: '#ffffff',
  /** The pane, where there is no Liquid Glass: see-through on web, over a blur. */
  pane: '#ffffff',
  paneOnBlur: '#ffffffb3',
  map: {
    ground: '#e6eae0',
    grid: '#d3d9cc',
    building: '#fbf6ea',
    room: '#f4eddc',
    edge: '#8b8676',
    /** What is chosen, or pointed at. */
    chosen: '#1a7fe8',
    overdue: '#e0482e',
    shade: '#c9c4b4',
  },
}

const dark: typeof light = {
  dark: true,
  background: '#111418',
  text: '#ffffff',
  faint: '#a0a0a5',
  border: '#ffffff40',
  link: '#5aaaff',
  onLink: '#ffffff',
  danger: '#ff6961',
  selected: '#ffffff1f',
  menu: '#48484a',
  pane: '#2c2c2e',
  paneOnBlur: '#38383acc',
  map: {
    ground: '#1d211f',
    grid: '#2b312d',
    building: '#6b6a66',
    room: '#3b3c39',
    edge: '#b3aea0',
    chosen: '#4a9dff',
    overdue: '#ff6b52',
    shade: '#4a4a4a',
  },
}

type Name = 'background' | 'text' | 'faint' | 'border' | 'link' | 'onLink' | 'danger' | 'selected' | 'pane'

/** The colours of the system itself, which web has none of. */
const system = (): Partial<Record<Name, ColorValue>> => {
  if (Platform.OS === 'ios') {
    const { ios } = Color
    return {
      background: ios.systemGroupedBackground,
      text: ios.label,
      faint: ios.secondaryLabel,
      border: ios.separator,
      link: ios.systemBlue,
      danger: ios.systemRed,
      selected: ios.tertiarySystemFill,
      pane: ios.secondarySystemBackground,
    }
  }
  if (Platform.OS === 'android') {
    const { dynamic } = Color.android // follows the wallpaper
    return {
      background: dynamic.surface,
      text: dynamic.onSurface,
      faint: dynamic.onSurfaceVariant,
      border: dynamic.outlineVariant,
      link: dynamic.primary,
      onLink: dynamic.onPrimary,
      danger: dynamic.error,
      selected: dynamic.secondaryContainer,
      pane: dynamic.surfaceContainer,
    }
  }
  return {}
}

export type Theme = Omit<typeof light, Name> & Record<Name, ColorValue>

/** The colours for what the device is set to, light or dark. */
export const useTheme = (): Theme => ({
  ...(useColorScheme() === 'dark' ? dark : light),
  ...system(),
})
