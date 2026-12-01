import { ScrollView } from 'react-native'
import { C } from '../theme'

/** Zone de contenu défilante (main de la maquette : 20 px en haut, 14 px sur les côtés, 18 px entre blocs). */
export default function Screen({ children, contentStyle, bottomPad = 28, scrollRef, ...rest }) {
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={[{ paddingHorizontal: 14, paddingTop: 20, gap: 18, paddingBottom: bottomPad }, contentStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      {...rest}
    >
      {children}
    </ScrollView>
  )
}
