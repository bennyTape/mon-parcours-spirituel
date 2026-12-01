import { ScrollView } from 'react-native'
import { C } from '../theme'

export default function Screen({ children, contentStyle, bottomPad = 24, ...rest }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={[{ padding: 16, gap: 14, paddingBottom: bottomPad }, contentStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      {...rest}
    >
      {children}
    </ScrollView>
  )
}
