import { Tabs } from 'expo-router'
import { AppHeader, TabBar } from '../../components/Shell'
import { C } from '../../theme'

export default function TabsLayout() {
  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={({ route }) => ({
        header: () => <AppHeader routeName={route.name} />,
        sceneStyle: { backgroundColor: C.bg },
      })}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="comptes-rendus" />
      <Tabs.Screen name="historique" />
      <Tabs.Screen name="profil" />
      <Tabs.Screen name="parametres" />
      <Tabs.Screen name="cr/[id]" />
    </Tabs>
  )
}
