import { useState } from 'react'
import { router } from 'expo-router'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import { Button, Card, Field, H1, Notice, Row, Select, StatusBadge, T } from '../../components/ui'
import { MONTHS } from '../../data/rubriques'
import { missingRequired, monthLabel, progress } from '../../data/calc'
import { View } from 'react-native'

export default function NewReport() {
  const { reports, openMonth, profile } = useApp()
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const existing = reports.find((r) => r.year === year && r.month === month)
  const years = [now.getFullYear() - 2, now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]
  const missing = missingRequired(profile)

  return (
    <Screen>
      <H1>Nouveau compte rendu</H1>
      <T muted>Choisissez le mois. Les dates des quatre semaines seront préremplies.</T>
      <Card style={{ gap: 14 }}>
        <Row align="flex-start">
          <View style={{ flex: 1 }}>
            <Field label="Mois" required>
              <Select label="Mois" value={month} onChange={setMonth} options={MONTHS.map((m, i) => [i + 1, m])} />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Année" required>
              <Select label="Année" value={year} onChange={setYear} options={years.map((y) => [y, String(y)])} />
            </Field>
          </View>
        </Row>

        {existing ? (
          <Notice icon="Info">
            Un compte rendu existe déjà pour {monthLabel(month, year)} ({progress(existing).percent} % rempli). Un seul compte rendu est possible par mois : vous pouvez le reprendre et le modifier.
          </Notice>
        ) : null}
        {existing ? <StatusBadge status={existing.status} /> : null}

        {missing.length > 0 ? (
          <Notice tone="warn" icon="User">
            Votre profil est incomplet. Vos informations (nom, église…) seront reprises automatiquement sur la fiche.
          </Notice>
        ) : null}
        {missing.length > 0 ? <Button variant="secondary" size="sm" icon="User" onPress={() => router.push('/profil')}>Compléter mon profil</Button> : null}

        <Button icon={existing ? 'Pencil' : 'FilePlus'} onPress={() => openMonth(year, month)}>
          {existing ? 'Reprendre ce compte rendu' : `Commencer ${monthLabel(month, year)}`}
        </Button>
      </Card>
    </Screen>
  )
}
