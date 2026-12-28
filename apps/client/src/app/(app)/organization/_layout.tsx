import { router, Stack } from 'expo-router'
import { Platform, Text, useWindowDimensions, View } from 'react-native'
import { Sidebar } from '../../../organization/Sidebar'
import { sections } from '../../../organization/sections'
import { Window } from '../../../organization/Window'
import { isWide } from '../../../pane/layout'
import { useTheme } from '../../../ui/theme'

/** Opened directly, a section still has the list to go back to. */
export const unstable_settings = { initialRouteName: 'index' }

const close = () => router.dismissTo('/')

/** Slides up over the map: a list that leads to the sections, or a sidebar beside them. */
export default function OrganizationLayout() {
  const wide = isWide(useWindowDimensions().width)
  const { text } = useTheme()
  return (
    <Window wide={wide} onClose={close}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {wide && <Sidebar />}
        <View style={{ flex: 1 }}>
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerBackButtonDisplayMode: 'minimal',
              // The sidebar goes everywhere already.
              ...(wide && { headerBackVisible: false, headerLeft: () => null, animation: 'none' }),
              ...(Platform.OS === 'ios'
                ? {
                    unstable_headerRightItems: () => [
                      { type: 'button', label: 'Close', icon: { type: 'sfSymbol', name: 'xmark' }, onPress: close },
                    ],
                  }
                : {
                    headerRight: () => (
                      <Text
                        role="button"
                        aria-label="Close"
                        onPress={close}
                        style={{ color: text, fontSize: 20, paddingHorizontal: 16, paddingVertical: 8 }}
                      >
                        ✕
                      </Text>
                    ),
                  }),
            }}
          >
            <Stack.Screen
              name="index"
              options={{
                title: wide ? sections[0].title : 'Organization',
                headerBackVisible: false,
                headerLeft: () => null,
              }}
            />
            <Stack.Screen name="general" options={{ title: 'General' }} />
            <Stack.Screen name="properties" options={{ title: 'Properties' }} />
            <Stack.Screen name="members" options={{ title: 'Members' }} />
          </Stack>
        </View>
      </View>
    </Window>
  )
}
