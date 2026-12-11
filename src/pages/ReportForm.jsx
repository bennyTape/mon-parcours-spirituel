import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../store'
import { repo } from '../data/storage'
import { SECTIONS, ALL_ROWS, MONTHS, JEUNE_DURATIONS } from '../data/rubriques'
import {
  fmtShort, monthLabel, progress, weekProgress, rowTotals, formatTm, missingRequired, weeksFor, formatAmount,
  patchReportValues, rowInput, weekRowFilled, formatHmTotal, recapWeekCells, recapMonthTotals, zeroWeekCells,
  jeuneCompletMonthTotal, jeuneCompletWeekTotal,
} from '../data/calc'
import {
  Button, Empty, Icon, IconButton, Modal, NumberStepper, Notice, Progress, StatusBadge, Confirm, Field,
} from '../components/ui'
import PreviewModal from '../components/PreviewModal'
import { ProfileFields, validateProfile } from './Profile'

function TabBtn({ t, tab, setTab, children, pct }) {
  return (
    <button className={`weektab ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)} aria-pressed={tab === t}>
      {children}
      {pct !== undefined && <div className="bar"><div style={{ width: `${pct * 100}%` }} /></div>}
    </button>
  )
}

function sectionFilled(report, section, w) {
  return section.rows.filter((r) => weekRowFilled(report, { kind: 'activity', ...r }, w)).length
}

function ActivityRowFooter({ row, report, t, settings, reveal }) {
  const gift = row.kind === 'gift'
  const input = rowInput(row)
  if (gift) {
    return (
      <div className="rowtotal">
        Total du mois : <b>{t.nb}</b> fois
        {' · '}{settings.maskAmounts && !reveal ? '•••••' : formatAmount(t.amount, settings.devise)}
      </div>
    )
  }
  if (input === 'nb_only') {
    return <div className="rowtotal">Total du mois : <b>{t.nb}</b>{row.nbHint ? ` ${row.nbHint}` : ''}</div>
  }
  if (input === 'hm') {
    return <div className="rowtotal">Total du mois : <b>{t.nb}</b> h · <b>{t.tm}</b> min ({formatHmTotal(t.nb, t.tm)})</div>
  }
  if (input === 'litterature') {
    return <div className="rowtotal">Total du mois : <b>{t.nb}</b> livre(s)</div>
  }
  if (input === 'evangelisation') {
    const v = report.values[row.id]
    const time = formatHmTotal(sumArr(v.hours), sumArr(v.tm))
    return (
      <div className="rowtotal">
        Total : <b>{t.nb}</b> sortie(s)
        {t.hasWon ? <> · <b>{t.won}</b> personne(s) gagnée(s)</> : null}
        {(sumArr(v.hours) || sumArr(v.tm)) ? <> · <b>{time}</b></> : null}
      </div>
    )
  }
  if (input === 'jeune_durations') {
    const kind = row.label?.toLowerCase() || 'jeûne'
    return <div className="rowtotal">Total du mois : <b>{jeuneCompletMonthTotal(report.values[row.id])}</b> jeûne(s) {kind} renseigné(s)</div>
  }
  return (
    <div className="rowtotal">
      Total du mois : <b>{t.nb}</b> fois · <b>{formatTm(t.tm, row.tmUnit)}</b>
    </div>
  )
}

const sumArr = (arr) => (arr || []).reduce((a, v) => a + (Number(v) || 0), 0)

function ActivityRow({ row, report, w, setCell, setTitle, setDuration, settings, reveal }) {
  const v = report.values[row.id]
  const t = rowTotals(report, row.id)
  const gift = row.kind === 'gift'
  const input = rowInput(row)

  const pair = (left, right) => (
    <>
      <div className="pair">{left}{right}</div>
      <ActivityRowFooter row={row} report={report} t={t} settings={settings} reveal={reveal} />
    </>
  )

  if (input === 'hm') {
    return (
      <div className="arow">
        <RowLabel row={row} />
        {pair(
          <NumberStepper label="Heures" value={v.nb[w]} max={999} onChange={(n) => setCell(row.id, 'nb', w, n)} />,
          <NumberStepper label="Minutes" value={v.tm[w]} step={5} max={99999} onChange={(n) => setCell(row.id, 'tm', w, n)} />,
        )}
      </div>
    )
  }

  if (input === 'nb_only') {
    return (
      <div className="arow">
        <RowLabel row={row} />
        <NumberStepper
          label={row.nbHint ? `Nombre (${row.nbHint})` : 'Nombre'}
          value={v.nb[w]}
          max={999}
          onChange={(n) => setCell(row.id, 'nb', w, n)}
        />
        <ActivityRowFooter row={row} report={report} t={t} settings={settings} reveal={reveal} />
      </div>
    )
  }

  if (input === 'litterature') {
    return (
      <div className="arow">
        <RowLabel row={row} />
        <div className="pair">
          <NumberStepper label="Nombre de livres" value={v.nb[w]} max={99} onChange={(n) => setCell(row.id, 'nb', w, n)} />
        </div>
        <Field label="Titres des livres lus" optional htmlFor={`lit-${row.id}-${w}`} hint="Séparez par des virgules si plusieurs">
          <textarea
            id={`lit-${row.id}-${w}`}
            className="textarea"
            rows={2}
            value={v.titles?.[w] || ''}
            onChange={(e) => setTitle(row.id, w, e.target.value)}
            placeholder="Ex. : Les Actes, Discipline spirituelle…"
          />
        </Field>
        <ActivityRowFooter row={row} report={report} t={t} settings={settings} reveal={reveal} />
      </div>
    )
  }

  if (input === 'evangelisation') {
    return (
      <div className="arow">
        <RowLabel row={row} />
        <div className="grid grid-2">
          <NumberStepper label="Sorties d'évangélisation" value={v.nb[w]} max={999} onChange={(n) => setCell(row.id, 'nb', w, n)} />
          <NumberStepper label="Personnes gagnées à Christ" value={v.won[w]} max={999} onChange={(n) => setCell(row.id, 'won', w, n)} />
          <NumberStepper label="Heures" value={v.hours[w]} max={999} onChange={(n) => setCell(row.id, 'hours', w, n)} />
          <NumberStepper label="Minutes" value={v.tm[w]} step={5} max={99999} onChange={(n) => setCell(row.id, 'tm', w, n)} />
        </div>
        <ActivityRowFooter row={row} report={report} t={t} settings={settings} reveal={reveal} />
      </div>
    )
  }

  if (input === 'jeune_durations') {
    return (
      <JeuneDurationsRow row={row} report={report} w={w} setDuration={setDuration} setTitle={setTitle} settings={settings} reveal={reveal} />
    )
  }

  return (
    <div className="arow">
      <RowLabel row={row} />
      {pair(
        <NumberStepper
          label={`Nb${row.nbHint ? ` (${row.nbHint})` : ''}`}
          value={v.nb[w]}
          max={999}
          onChange={(n) => setCell(row.id, 'nb', w, n)}
        />,
        gift ? (
          <NumberStepper
            label={`Montant (${settings.devise})`}
            value={v.amount[w]}
            step={500}
            max={999999999}
            masked={settings.maskAmounts && !reveal}
            onChange={(n) => setCell(row.id, 'amount', w, n)}
          />
        ) : (
          <NumberStepper
            label={`Tm (${row.tmUnit === 'h' ? 'heures' : 'minutes'})`}
            value={v.tm[w]}
            decimals={row.tmUnit === 'h'}
            step={row.tmUnit === 'h' ? 1 : 5}
            max={row.tmUnit === 'h' ? 999 : 99999}
            onChange={(n) => setCell(row.id, 'tm', w, n)}
          />
        ),
      )}
    </div>
  )
}

function RowLabel({ row }) {
  return (
    <div className="lab">
      <span className="num">{row.num}</span>
      <div className="grow">
        {row.parent && <div className="parent">{row.parent}</div>}
        <div className="bold">{row.label}</div>
      </div>
    </div>
  )
}

function JeuneDurationsRow({ row, report, w, setDuration, setTitle, settings, reveal }) {
  const [durOpen, setDurOpen] = useState(false)
  const v = report.values[row.id]
  const t = rowTotals(report, row.id)
  const kind = row.label?.toLowerCase() || 'jeûne'
  return (
    <div className="arow">
      <RowLabel row={row} />
      <div className={`acc ${durOpen ? 'open' : ''}`} style={{ marginTop: 8 }}>
        <button type="button" className="acc-head" aria-expanded={durOpen} onClick={() => setDurOpen((o) => !o)}>
          <span className="grow bold">Préciser la durée du jeûne {kind}</span>
          <span className="xs muted">{jeuneCompletWeekTotal(v, w)} saisi(s) cette semaine</span>
          <Icon name="ChevronDown" className="chev" />
        </button>
        {durOpen && (
          <div className="acc-body stack-sm">
            <div className="grid grid-2">
              {JEUNE_DURATIONS.map((d) => (
                <NumberStepper
                  key={d.key}
                  label={d.label}
                  value={v.durations?.[d.key]?.[w]}
                  max={99}
                  onChange={(n) => setDuration(row.id, d.key, w, n)}
                />
              ))}
            </div>
            <Field label="Précision (autre durée)" optional htmlFor={`jca-${w}`}>
              <input
                id={`jca-${w}`}
                className="input"
                value={v.durationsAutre?.[w] || ''}
                onChange={(e) => setTitle(row.id, w, e.target.value, 'durationsAutre')}
                placeholder="Ex. : 15 jours"
              />
            </Field>
          </div>
        )}
      </div>
      <ActivityRowFooter row={row} report={report} t={t} settings={settings} reveal={reveal} />
    </div>
  )
}

export default function ReportForm({ id }) {
  const { navigate, settings, toast, refresh, deleteReport, profile } = useApp()
  const [report, setReport] = useState(undefined)
  const [tab, setTab] = useState('w0')
  const [open, setOpen] = useState({ perso: true })
  const [saveState, setSaveState] = useState('saved')
  const [modal, setModal] = useState(null) // 'preview' | 'complete' | 'info' | 'delete'
  const [reveal, setReveal] = useState(false)
  const dirty = useRef(false)
  const timer = useRef(null)

  useEffect(() => {
    repo.getReport(id).then((r) => (r ? setReport(patchReportValues(r)) : setReport(null)))
  }, [id])

  const persist = useCallback(async (r) => {
    setSaveState('saving')
    try {
      await repo.saveReport(r)
      await refresh()
      setSaveState('saved')
    } catch (e) {
      setSaveState('error')
      toast(e.message || 'Erreur d\'enregistrement', 'CircleAlert')
    }
  }, [refresh, toast])

  // Enregistrement automatique (anti-rebond 700 ms)
  useEffect(() => {
    if (!report || !dirty.current) return
    setSaveState('saving')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => persist(report), 700)
    return () => clearTimeout(timer.current)
  }, [report, persist])

  const update = (fn) => { dirty.current = true; setReport((r) => fn(structuredClone(r))) }
  const setCell = (rowId, field, w, val) => update((r) => {
    if (!r.values[rowId][field]) r.values[rowId][field] = [null, null, null, null]
    r.values[rowId][field][w] = val
    return r
  })
  const setTitle = (rowId, w, val, key = 'titles') => update((r) => {
    if (!r.values[rowId][key]) r.values[rowId][key] = ['', '', '', '']
    r.values[rowId][key][w] = val
    return r
  })
  const setDuration = (rowId, durKey, w, val) => update((r) => {
    if (!r.values[rowId].durations) r.values[rowId].durations = {}
    if (!r.values[rowId].durations[durKey]) r.values[rowId].durations[durKey] = [null, null, null, null]
    r.values[rowId].durations[durKey][w] = val
    return r
  })

  if (report === undefined) return null
  if (report === null)
    return <Empty icon="FileText" title="Compte rendu introuvable" text="Il a peut-être été supprimé."
      action={<Button onClick={() => navigate('/comptes-rendus')}>Mes comptes rendus</Button>} />

  const prog = progress(report)
  const missing = missingRequired(report.profile)
  const wi = tab.startsWith('w') ? +tab[1] : -1

  const fillZeros = (w) => update((r) => {
    for (const row of ALL_ROWS) zeroWeekCells(r, row, w)
    return r
  })

  const saveDraft = async () => {
    clearTimeout(timer.current)
    const r = { ...report, status: report.status === 'brouillon' ? 'brouillon' : report.status }
    await persist(r)
    toast('Brouillon enregistré', 'Save')
  }

  const markComplete = async (zeros) => {
    clearTimeout(timer.current)
    let r = structuredClone(report)
    if (zeros) for (let w = 0; w < 4; w++) for (const row of ALL_ROWS) zeroWeekCells(r, row, w)
    r.status = 'complete'
    dirty.current = false
    setReport(r)
    await persist(r)
    setModal(null)
    toast('Compte rendu marqué comme complété')
  }

  const tryComplete = () => {
    if (missing.length) { setModal('info'); return toast('Complétez d\'abord les informations obligatoires', 'CircleAlert') }
    setModal('complete')
  }

  return (
    <div className="stack">
      {/* En-tête */}
      <div className="row between wrap">
        <div className="row">
          <IconButton icon="ChevronLeft" label="Retour" onClick={() => navigate('/comptes-rendus')} />
          <div>
            <div className="row wrap" style={{ gap: 8 }}>
              <h1>{monthLabel(report.month, report.year)}</h1>
              <StatusBadge status={report.status} />
              {report.demo && <span className="badge demo">Démo</span>}
            </div>
            <span className={`savepill ${saveState === 'saving' ? 'saving' : ''}`}>
              <span className="dot" style={saveState === 'error' ? { background: 'var(--danger)' } : null} />
              {saveState === 'saving' ? 'Enregistrement…' : saveState === 'error' ? 'Non enregistré' : 'Enregistré automatiquement'}
            </span>
          </div>
        </div>
        <IconButton icon="Trash2" label="Supprimer ce compte rendu" onClick={() => setModal('delete')} />
      </div>

      {/* Progression + identité */}
      <div className="card stack-sm">
        <div className="row between">
          <span className="small bold">Remplissage : {prog.percent} %</span>
          <span className="xs muted">{prog.rowsDone}/{prog.rowsTotal} lignes complètes</span>
        </div>
        <Progress value={prog.percent} />
        <div className="divider" />
        <div className="row between">
          <div className="grow small">
            <div className="bold">{[report.profile.nom, report.profile.prenoms].filter(Boolean).join(' ') || 'Nom et prénoms non renseignés'}</div>
            <div className="muted xs">{report.profile.eglise || 'Église locale non renseignée'}{report.profile.faiseur ? ` · Faiseur : ${report.profile.faiseur}` : ''}</div>
          </div>
          <Button variant="secondary" size="sm" icon="Pencil" onClick={() => setModal('info')}>Informations</Button>
        </div>
        {missing.length > 0 && <Notice tone="warn" icon="CircleAlert">Champs obligatoires manquants : nom, prénoms et église locale sont requis pour finaliser.</Notice>}
      </div>

      {/* Onglets semaines */}
      <div className="weektabs" role="tablist">
        {report.weeks.map((w, i) => (
          <TabBtn key={i} tab={tab} setTab={setTab} t={`w${i}`} pct={weekProgress(report, i)}>
            <div className="t">Semaine {i + 1}</div>
            <div className="d">{fmtShort(w.from)} → {fmtShort(w.to)}</div>
          </TabBtn>
        ))}
        <TabBtn tab={tab} setTab={setTab} t="recap"><div className="t">Totaux</div><div className="d">du mois</div></TabBtn>
        <TabBtn tab={tab} setTab={setTab} t="notes"><div className="t">Notes</div><div className="d">& prière</div></TabBtn>
      </div>

      {wi >= 0 && (
        <>
          <div className="card stack-sm">
            <div className="row between wrap">
              <span className="label">Période de la semaine {wi + 1}</span>
              <Button variant="ghost" size="sm" icon="Check" onClick={() => fillZeros(wi)}>Cases vides → 0</Button>
            </div>
            <div className="grid grid-2">
              <Field label="Du" htmlFor="wf">
                <input id="wf" type="date" className="input" value={report.weeks[wi].from}
                  onChange={(e) => update((r) => { r.weeks[wi].from = e.target.value; return r })} />
              </Field>
              <Field label="Au" htmlFor="wt">
                <input id="wt" type="date" className="input" value={report.weeks[wi].to} min={report.weeks[wi].from}
                  onChange={(e) => update((r) => { r.weeks[wi].to = e.target.value; return r })} />
              </Field>
            </div>
            <p className="xs muted">Chaque rubrique a sa propre saisie (heures/minutes, chapitres, sorties d'évangélisation, etc.). Tout est facultatif : laissez vide ce qui ne vous concerne pas.</p>
          </div>

          <div>
            {SECTIONS.map((s, si) => {
              const isOpen = !!open[s.id]
              return (
                <div key={s.id} className={`acc ${isOpen ? 'open' : ''}`}>
                  <button className="acc-head" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))}>
                    <span className="ico"><Icon name={s.icon} /></span>
                    <span className="grow">
                      <span className="bold" style={{ display: 'block' }}>{si + 1}. {s.title}</span>
                      <span className="xs muted">{sectionFilled(report, s, wi)}/{s.rows.length} renseigné(s){s.confidential ? ' · confidentiel' : ''}</span>
                    </span>
                    {s.confidential && (
                      <span onClick={(e) => { e.stopPropagation(); setReveal((v) => !v) }} role="button" tabIndex={0}
                        aria-label={reveal ? 'Masquer les montants' : 'Afficher les montants'} style={{ padding: 6, color: 'var(--muted)' }}>
                        <Icon name={reveal ? 'EyeOff' : 'Eye'} size={18} />
                      </span>
                    )}
                    <Icon name="ChevronDown" className="chev" />
                  </button>
                  {isOpen && (
                    <div className="acc-body">
                      {s.confidential && <p className="xs muted" style={{ marginTop: 10 }}><Icon name="Lock" size={12} /> Montants masqués à l'écran, exclus des graphiques et du PDF par défaut.</p>}
                      {s.rows.map((r) => (
                        <ActivityRow key={r.id} row={{ kind: 'activity', ...r }} report={report} w={wi} setCell={setCell} setTitle={setTitle} setDuration={setDuration} settings={settings} reveal={reveal} />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="row between">
            <Button variant="secondary" icon="ChevronLeft" disabled={wi === 0} onClick={() => setTab(`w${wi - 1}`)}>Semaine {wi}</Button>
            <Button variant="secondary" onClick={() => setTab(wi === 3 ? 'recap' : `w${wi + 1}`)}>
              {wi === 3 ? 'Voir les totaux' : `Semaine ${wi + 2}`} <Icon name="ChevronRight" size={18} />
            </Button>
          </div>
        </>
      )}

      {tab === 'recap' && (
        <div className="stack-sm">
          <p className="small muted">Totaux calculés à partir des quatre semaines. Col. 1 / col. 2 selon la rubrique (voir le formulaire).</p>
          <div className="tablewrap">
            <table className="t">
              <thead>
                <tr>
                  <th>Rubrique</th>
                  {[1, 2, 3, 4].map((i) => <th key={i} colSpan={2}>S{i}</th>)}
                  <th colSpan={2} style={{ background: 'var(--gold-50)', color: 'var(--gold-600)' }}>Total</th>
                </tr>
                <tr><th />{[0, 1, 2, 3, 4].flatMap((i) => [<th key={`n${i}`}>Nb</th>, <th key={`t${i}`}>Tm</th>])}</tr>
              </thead>
              <tbody>
                {SECTIONS.map((s, si) => [
                  <tr className="sec" key={s.id}><td colSpan={11}>{si + 1}. {s.title}</td></tr>,
                  ...s.rows.map((r) => {
                    const v = report.values[r.id]
                    const t = rowTotals(report, r.id)
                    const gift = r.kind === 'gift'
                    const hide = settings.maskAmounts && !reveal
                    const opts = { hideAmount: hide, devise: settings.devise, report }
                    const [totA, totB] = recapMonthTotals({ kind: 'activity', ...r }, t, opts)
                    return (
                      <tr key={r.id}>
                        <td><span className="xs muted">{r.num}. </span>{r.parent ? `${r.parent} : ` : ''}{r.label}{!gift && rowInput(r) === 'nb_tm' && r.tmUnit === 'h' ? ' (h)' : ''}</td>
                        {[0, 1, 2, 3].flatMap((w) => {
                          const [a, b] = recapWeekCells({ kind: 'activity', ...r }, v, w, opts)
                          return [<td key={`n${w}`}>{a || '–'}</td>, <td key={`t${w}`}>{b || '–'}</td>]
                        })}
                        <td className="tot">{totA || '–'}</td>
                        <td className="tot">{totB || '–'}</td>
                      </tr>
                    )
                  }),
                ])}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="card stack">
          <Field label="Informations spéciales" optional htmlFor="info" hint="Événements, difficultés, joies du mois…">
            <textarea id="info" className="textarea" value={report.infosSpeciales}
              onChange={(e) => update((r) => { r.infosSpeciales = e.target.value; return r })} />
          </Field>
          <Field label="Besoin de prière" optional htmlFor="bp">
            <textarea id="bp" className="textarea" value={report.besoinPriere}
              onChange={(e) => update((r) => { r.besoinPriere = e.target.value; return r })} />
          </Field>
          <Notice icon="Lock">Votre besoin de prière est confidentiel : il n'apparaît ni sur le tableau de bord, ni dans les graphiques, uniquement sur votre fiche.</Notice>
        </div>
      )}

      {/* Barre d'actions */}
      <div className="actionbar">
        <Button variant="secondary" icon="Save" onClick={saveDraft}><span className="hide-mobile">Enregistrer comme </span>brouillon</Button>
        <Button variant="secondary" icon="Eye" onClick={() => setModal('preview')}>Prévisualiser</Button>
        {report.status === 'brouillon'
          ? <Button icon="CircleCheck" onClick={tryComplete}>Terminer</Button>
          : <Button variant="gold" icon="Download" onClick={() => setModal('preview')}>PDF</Button>}
      </div>

      {modal === 'preview' && <PreviewModal report={report} onClose={() => setModal(null)} />}

      {modal === 'complete' && (
        <Confirm
          title="Marquer comme complété ?"
          message={prog.percent < 100
            ? `Le compte rendu est rempli à ${prog.percent} %. Les cases vides resteront vides sur la fiche. Vous pourrez toujours le modifier ensuite.`
            : 'Toutes les cases sont renseignées. Vous pourrez toujours le modifier ensuite.'}
          confirmLabel="Marquer complété"
          onCancel={() => setModal(null)}
          onConfirm={() => markComplete(false)}
        >
          {prog.percent < 100 && <Button variant="secondary" icon="Check" onClick={() => markComplete(true)}>Remplacer les cases vides par 0 et terminer</Button>}
        </Confirm>
      )}

      {modal === 'delete' && (
        <Confirm danger title="Supprimer ce compte rendu ?"
          message={`Le compte rendu de ${monthLabel(report.month, report.year)} sera définitivement supprimé de cet appareil. Cette action est irréversible.`}
          confirmLabel="Supprimer définitivement"
          onCancel={() => setModal(null)}
          onConfirm={async () => { clearTimeout(timer.current); await deleteReport(report.id); toast('Compte rendu supprimé', 'Trash2'); navigate('/comptes-rendus') }} />
      )}

      {modal === 'info' && (
        <InfoModal report={report} profile={profile} onClose={() => setModal(null)}
          onSave={(patch) => { update((r) => ({ ...r, ...patch })); setModal(null); toast('Informations mises à jour') }} />
      )}
    </div>
  )
}

function InfoModal({ report, profile, onClose, onSave }) {
  const { reports } = useApp()
  const [p, setP] = useState(report.profile)
  const [month, setMonth] = useState(report.month)
  const [year, setYear] = useState(report.year)
  const [errors, setErrors] = useState({})
  const clash = reports.some((r) => r.id !== report.id && r.year === year && r.month === month)
  const now = new Date().getFullYear()

  const save = () => {
    const e = validateProfile(p)
    setErrors(e)
    if (Object.keys(e).length || clash) return
    const patch = { profile: p, month, year }
    if (month !== report.month || year !== report.year) patch.weeks = weeksFor(year, month)
    onSave(patch)
  }
  return (
    <Modal title="Informations du compte rendu" icon="User" onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button icon="Check" onClick={save}>Valider</Button></>}>
      <div className="stack">
        <div className="grid grid-2">
          <Field label="Mois" required htmlFor="im">
            <select id="im" className="select" value={month} onChange={(e) => setMonth(+e.target.value)}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </Field>
          <Field label="Année" required htmlFor="iy">
            <select id="iy" className="select" value={year} onChange={(e) => setYear(+e.target.value)}>
              {[now - 2, now - 1, now, now + 1].map((y) => <option key={y}>{y}</option>)}
            </select>
          </Field>
        </div>
        {clash && <Notice tone="danger" icon="CircleAlert">Un compte rendu existe déjà pour ce mois.</Notice>}
        <Button variant="ghost" size="sm" icon="RotateCcw" onClick={() => setP({ ...profile })}>Reprendre les informations de mon profil</Button>
        <ProfileFields value={p} onChange={setP} errors={errors} />
      </div>
    </Modal>
  )
}
