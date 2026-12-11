import { SECTIONS, MONTHS } from '../data/rubriques'
import { fmtShort, rowTotals, rowInput, recapWeekCells, recapMonthTotals } from '../data/calc'

// Fiche mensuelle au format A4 portrait, en HTML/CSS. Le même document sert à l'aperçu (WebView)
// et à la génération du PDF réel (expo-print → texte vectoriel, sélectionnable, imprimable).

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const cell = (v) => (v === null || v === undefined || v === '' ? '' : esc(v))
const dots = '........................'

export const A4 = { width: 595, height: 842 }

export function buildFicheHtml(report, { blank = false, includeAmounts = false, devise = 'FCFA' } = {}) {
  const p = blank ? {} : report?.profile || {}
  const f = (v) => (blank || !String(v || '').trim() ? dots : esc(v))
  const weeks = report?.weeks || []

  const head1 = [0, 1, 2, 3].map((w) => {
    const sub = blank || !weeks[w] ? 'Du ...... au ......' : `Du ${fmtShort(weeks[w].from)} au ${fmtShort(weeks[w].to)}`
    return `<th colspan="2">Semaine ${w + 1}<br><span class="sub">${sub}</span></th>`
  }).join('')

  let body = ''
  SECTIONS.forEach((s, si) => {
    body += `<tr class="sec"><td colspan="12">${si + 1}. ${esc(s.title.toUpperCase())}</td></tr>`
    const seen = new Set()
    for (const r of s.rows) {
      if (r.parent && !seen.has(r.num)) {
        seen.add(r.num)
        body += `<tr><td class="c">${r.num}</td><td class="l par" colspan="11">${esc(r.parent)} :</td></tr>`
      }
      const gift = r.kind === 'gift'
      const v = report?.values?.[r.id]
      // Les deux colonnes de chaque semaine dépendent du mode de saisie de la rubrique.
      const opts = { hideAmount: !includeAmounts, devise, report }
      let cells = ''
      for (let w = 0; w < 4; w++) {
        const [a, b] = blank ? ['', ''] : recapWeekCells(r, v, w, opts)
        cells += `<td class="c">${cell(a)}</td><td class="c">${b === '•' ? '&bull;' : cell(b)}</td>`
      }
      const [totNb, totTm] = !blank && report ? recapMonthTotals(r, rowTotals(report, r.id), opts) : ['', '']
      const label = `${r.parent ? '&ndash; ' : ''}${esc(r.label)}${!gift && rowInput(r) === 'nb_tm' && r.tmUnit === 'h' ? ' (h)' : ''}`
      body += `<tr><td class="c">${r.parent ? '' : r.num}</td><td class="l">${label}</td>${cells}<td class="c tot">${esc(totNb)}</td><td class="c tot">${esc(totTm)}</td></tr>`
    }
  })

  const info = (label, value) => `<div><b>${label} :</b> ${f(value)}</div>`
  const legend = includeAmounts
    ? `Les deux colonnes de chaque semaine d&eacute;pendent de la rubrique (heures et minutes, chapitres, sorties d'&eacute;vang&eacute;lisation, livres, dur&eacute;es de je&ucirc;ne&hellip;) &middot; Dons : 2e colonne = montant (${esc(devise)}).`
    : "Les deux colonnes de chaque semaine d&eacute;pendent de la rubrique (heures et minutes, chapitres, sorties d'&eacute;vang&eacute;lisation, livres, dur&eacute;es de je&ucirc;ne&hellip;) &middot; Dons : montants non inclus (confidentiels)."
  const gen = new Date().toLocaleDateString('fr-FR')

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=${A4.width}, user-scalable=yes">
<style>
@page { size: A4; margin: 0 }
* { box-sizing: border-box }
html, body { margin: 0; padding: 0; background: #fff }
body { width: ${A4.width}px; padding: 24px 28px 30px; font-family: Helvetica, Arial, sans-serif; color: #26343d; font-size: 8px; line-height: 1.25 }
.gold { height: 2.4px; background: #c0923b; margin-bottom: 8px }
h1 { margin: 0; text-align: center; color: #1c4e79; font-size: 12.5px; letter-spacing: .01em }
.month { text-align: center; font-weight: 700; font-size: 10px; margin: 4px 0 2px }
.demo { text-align: center; color: #c83c3c; font-size: 7.5px; font-weight: 700 }
.info { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 3px 10px; margin: 8px 0 6px; font-size: 8px }
.info b { color: #1c4e79 }
table { width: 100%; border-collapse: collapse; table-layout: fixed }
th, td { border: .5px solid #cdd8e0; padding: 2px 2px; vertical-align: middle }
th { background: #1c4e79; color: #fff; font-size: 7px }
th.g { background: #c0923b }
th .sub { font-weight: 400; font-size: 6.3px }
td.c { text-align: center; word-wrap: break-word; font-size: 7.4px }
td.l { text-align: left; padding-left: 4px }
td.par { font-weight: 700 }
tr.sec td { background: #eaf3f8; color: #1c4e79; font-weight: 700; font-size: 7px }
td.tot { background: #fbf4e6; font-weight: 700 }
col.n { width: 6% } col.a { width: 33% } col.s { width: 6.7% } col.t1 { width: 6.5% } col.t2 { width: 8.2% }
.legend { font-style: italic; color: #646e7d; font-size: 6.6px; margin: 4px 0 6px }
.box { border: .5px solid #cdd8e0; border-radius: 4px; padding: 5px 7px; min-height: 38px; margin-bottom: 6px; white-space: pre-wrap; word-wrap: break-word }
.box b { color: #1c4e79; font-size: 8.5px; display: block; margin-bottom: 2px }
.sign { display: flex; gap: 16px; margin-top: 12px; font-size: 8px }
.sign div { flex: 1; display: flex; gap: 6px; align-items: flex-end }
.sign span { flex: 1; border-bottom: .5px solid #999; height: 10px }
.foot { margin-top: 10px; color: #828a96; font-size: 6.4px; display: flex; justify-content: space-between }
</style></head><body>
<div class="gold"></div>
<h1>FICHE MENSUELLE D'&Eacute;VALUATION DU TRAVAIL SPIRITUEL PERSONNEL</h1>
<div class="month">${blank ? 'Mois de : ............................ &nbsp; Ann&eacute;e : ............' : `Mois de : ${esc(MONTHS[report.month - 1])} ${report.year}`}</div>
${!blank && report?.demo ? '<div class="demo">DONN&Eacute;ES DE D&Eacute;MONSTRATION &mdash; NE PAS TRANSMETTRE</div>' : ''}
<div class="info">
${info('&Eacute;glise locale', p.eglise)}${info('Zone', p.zone)}${info('Assembl&eacute;e', p.assemblee)}
${info('Nom et pr&eacute;noms', [p.nom, p.prenoms].filter(Boolean).join(' '))}${info('Nombre de disciples', p.nbDisciples)}${info('Contacts', p.contacts)}
${info('Adresse e-mail', p.email)}${info('Faiseur de disciple', p.faiseur)}<div></div>
</div>
<table>
<colgroup><col class="n"><col class="a">${'<col class="s"><col class="s">'.repeat(4)}<col class="t1"><col class="t2"></colgroup>
<thead>
<tr><th rowspan="2">N&deg;</th><th rowspan="2" style="text-align:left;padding-left:4px">Activit&eacute;s</th>${head1}<th colspan="2" class="g">Total du mois</th></tr>
<tr>${'<th>Nb</th><th>Tm</th>'.repeat(4)}<th class="g">Nb</th><th class="g">Tm</th></tr>
</thead>
<tbody>${body}</tbody>
</table>
<div class="legend">${legend}</div>
<div class="box"><b>Informations sp&eacute;ciales</b>${blank ? '' : esc(report?.infosSpeciales)}</div>
<div class="box"><b>Besoin de pri&egrave;re (confidentiel)</b>${blank ? '' : esc(report?.besoinPriere)}</div>
<div class="sign"><div>Signature du disciple : <span></span></div><div>Visa du faiseur de disciple : <span></span></div></div>
<div class="foot"><span>Mon Parcours Spirituel &middot; Document personnel et confidentiel &middot; G&eacute;n&eacute;r&eacute; le ${gen}</span><span>Page 1 / 1</span></div>
</body></html>`
}
