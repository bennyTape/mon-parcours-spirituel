import { Pressable, View } from 'react-native'
import { Tabs, router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon, IconButton } from '../../components/ui'
import { C, SERIF } from '../../theme'

const tab = (title, icon) => ({
  title,
  tabBarIcon: ({ color }) => <Icon name={icon} size={22} color={color} />,
})

export default function TabsLayout() {
  const insets = useSafeAreaInsets()
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#fff' },
        headerTitleStyle: { fontFamily: SERIF, color: C.blue700 },
        headerRight: () => (
          <View style={{ marginRight: 6 }}>
            <IconButton plain icon="Settings" label="Paramètres" onPress={() => router.push('/parametres')} />
          </View>
        ),
        tabBarActiveTintColor: C.blue,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', lineHeight: 15 },
        tabBarStyle: { height: 72 + insets.bottom, paddingTop: 6, paddingBottom: 10 + insets.bottom, borderTopColor: C.line },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ ...tab('Accueil', 'LayoutDashboard'), headerTitle: 'Mon Parcours Spirituel' }} />
      <Tabs.Screen name="comptes-rendus" options={{ ...tab('Fiches', 'Files'), headerTitle: 'Mes comptes rendus' }} />
      <Tabs.Screen
        name="nouveau"
        options={{
          title: 'Nouveau', headerTitle: 'Nouveau compte rendu', tabBarLabel: () => null,
          tabBarButton: ({ onPress, accessibilityState }) => (
            <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Nouveau compte rendu" accessibilityState={accessibilityState}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-start' }}>
              <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center', marginTop: -18, borderWidth: 3, borderColor: '#fff' }}>
                <Icon name="Plus" size={26} color="#fff" />
              </View>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen name="historique" options={{ ...tab('Historique', 'ChartLine'), headerTitle: 'Historique et graphiques' }} />
      <Tabs.Screen name="profil" options={{ ...tab('Profil', 'User'), headerTitle: 'Mon profil' }} />
    </Tabs>
  )
}
