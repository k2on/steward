import { useColorScheme } from 'react-native'

const light = {
  dark: false,
  background: '#ffffff',
  text: '#000000',
  faint: '#6b6b6b',
  border: '#00000040',
  link: '#0066cc',
  danger: '#d70015',
  /** What floats over the pane. */
  menu: '#ffffff',
  /** The pane, where there is no Liquid Glass: see-through on web, over a blur. */
  pane: '#ffffff',
  paneOnBlur: '#ffffffb3',
  map: {
    ground: '#e6eae0',
    axis: '#c3cabb',
    grid: '#d3d9cc',
    building: '#fbf6ea',
    edge: '#8b8676',
    shade: '#c9c4b4',
  },
}

const dark: Theme = {
  dark: true,
  background: '#000000',
  text: '#ffffff',
  faint: '#a0a0a5',
  border: '#ffffff40',
  link: '#5aaaff',
  danger: '#ff6961',
  menu: '#48484a',
  pane: '#2c2c2e',
  paneOnBlur: '#38383acc',
  map: {
    ground: '#1d211f',
    axis: '#3c443f',
    grid: '#2b312d',
    building: '#6b6a66',
    edge: '#b3aea0',
    shade: '#4a4a4a',
  },
}

export type Theme = typeof light

/** The colours for what the device is set to, light or dark. */
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light)
