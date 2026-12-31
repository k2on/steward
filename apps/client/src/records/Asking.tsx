import { ActivityIndicator, Text } from 'react-native'
import { useTheme } from '../ui/theme'

const says = {
  unclear: 'That isn’t something to search for here. Try “roofs due in the next 5 years”.',
  failed: 'Searching in your own words isn’t working right now. Names still do.',
}

/** While a question is out, or when nothing came of it. */
export function Asking({ state }: { state: 'asking' | keyof typeof says }) {
  const { faint } = useTheme()
  if (state === 'asking') return <ActivityIndicator aria-label="Searching" color={faint} style={{ marginTop: 24 }} />
  return (
    <Text role="alert" style={{ margin: 24, color: faint, fontSize: 15, textAlign: 'center' }}>
      {says[state]}
    </Text>
  )
}
