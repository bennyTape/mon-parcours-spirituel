import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import { SECTIONS, MONTHS } from '../data/rubriques'
import { fmtShort, rowTotals, fileName, recapWeekCells, recapMonthTotals, rowInput } from '../data/calc'
import { saveFile } from '../utils/saveFile'

// Génère un VRAI document PDF vectoriel (texte sélectionnable), format A4 portrait,
// reproduisant la fiche papier : en-tête, informations du disciple, tableau des
// 18 rubriques sur 4 semaines (Nb / Tm) + totaux, informations spéciales, besoin de prière.

const BLUE = [28, 78, 121]
const BLUE_LIGHT = [234, 243, 248]
const GOLD = [192, 146, 59]
const INK = [38, 52, 61]

const cell = (v) => (v === null || v === undefined || v === '' ? '' : String(v))

export function buildPdf(report, { blank = false, includeAmounts = false, devise = 'FCFA' } = {}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  const W = doc.internal.pageSize.getWidth()
  const M = 10
  const p = blank ? {} : report?.profile || {}

  doc.setProperties({
    title: blank ? 'Fiche mensuelle vierge' : fileName(report).replace('.pdf', ''),
    subject: "Fiche mensuelle d'évaluation du travail spirituel personnel",
    creator: 'Mon Parcours Spirituel',
  })

  // ---- En-tête
  doc.setFillColor(...GOLD)
  doc.rect(M, 8, W - 2 * M, 0.8, 'F')
  doc.setTextColor(...BLUE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12.5)
  doc.text("FICHE MENSUELLE D'ÉVALUATION DU TRAVAIL SPIRITUEL PERSONNEL", W / 2, 15, { align: 'center' })
  doc.setFontSize(10)
  doc.setTextColor(...INK)
  const moisTxt = blank ? 'Mois de : ............................   Année : ............' : `Mois de : ${MONTHS[report.month - 1]} ${report.year}`
  doc.text(moisTxt, W / 2, 21, { align: 'center' })

  if (!blank && report?.demo) {
    doc.setFontSize(8)
    doc.setTextColor(200, 60, 60)
    doc.text('DONNÉES DE DÉMONSTRATION — NE PAS TRANSMETTRE', W / 2, 25.5, { align: 'center' })
  }

  // ---- Informations du disciple
  const dots = '........................'
  const f = (v) => (blank || !String(v || '').trim() ? dots : String(v))
  const info = [
    [['Église locale', p.eglise], ['Zone', p.zone], ['Assemblée', p.assemblee]],
    [['Nom et prénoms', [p.nom, p.prenoms].filter(Boolean).join(' ')], ['Nombre de disciples', p.nbDisciples], ['Contacts', p.contacts]],
    [['Adresse e-mail', p.email], ['Faiseur de disciple', p.faiseur], null],
  ]
  autoTable(doc, {
    startY: 28,
    margin: { left: M, right: M },
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: { top: 0.7, bottom: 0.7, left: 1.2, right: 1.2 }, textColor: INK, overflow: 'linebreak' },
    body: info.map((line) =>
      line.flatMap((c) =>
        c
          ? [{ content: c[0] + ' :', styles: { fontStyle: 'bold', textColor: BLUE } }, f(c[1])]
          : ['', ''],
      ),
    ),
    columnStyles: { 0: { cellWidth: 27 }, 1: { cellWidth: 36 }, 2: { cellWidth: 30 }, 3: { cellWidth: 28 }, 4: { cellWidth: 22 }, 5: { cellWidth: 45 } },
  })

  // ---- Tableau principal
  const weeks = report?.weeks || []
  const weekHead = [0, 1, 2, 3].map((w) => ({
    content: blank || !weeks[w]
      ? `Semaine ${w + 1}\nDu ...... au ......`
      : `Semaine ${w + 1}\nDu ${fmtShort(weeks[w].from)} au ${fmtShort(weeks[w].to)}`,
    colSpan: 2,
    styles: { halign: 'center' },
  }))
  const head = [
    [
      { content: 'N°', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } },
      { content: 'Activités', rowSpan: 2, styles: { valign: 'middle' } },
      ...weekHead,
      { content: 'Total du mois', colSpan: 2, styles: { halign: 'center', fillColor: GOLD } },
    ],
    [...Array(4).fill(0).flatMap(() => ['Nb', 'Tm']), { content: 'Nb', styles: { fillColor: GOLD } }, { content: 'Tm', styles: { fillColor: GOLD } }].map((c) =>
      typeof c === 'string' ? { content: c, styles: { halign: 'center' } } : { ...c, styles: { ...c.styles, halign: 'center' } },
    ),
  ]

  const body = []
  let seenParent = new Set()
  SECTIONS.forEach((s, si) => {
    body.push([{
      content: `${si + 1}. ${s.title.toUpperCase()}`,
      colSpan: 12,
      styles: { fillColor: BLUE_LIGHT, textColor: BLUE, fontStyle: 'bold' },
    }])
    for (const r of s.rows) {
      if (r.parent && !seenParent.has(r.num)) {
        seenParent.add(r.num)
        body.push([{ content: String(r.num), styles: { halign: 'center' } }, { content: `${r.parent} :`, colSpan: 11, styles: { fontStyle: 'bold' } }])
      }
      const isGift = r.kind === 'gift'
      const unit = isGift ? '' : rowInput(r) === 'nb_tm' && r.tmUnit === 'h' ? ' (h)' : ''
      const label = (r.parent ? '   – ' : '') + r.label + unit
      const v = report?.values?.[r.id]
      // Les deux colonnes de chaque semaine dépendent du mode de saisie de la rubrique.
      const opts = { hideAmount: !includeAmounts, devise, report }
      const cells = []
      for (let w = 0; w < 4; w++) {
        if (blank) { cells.push('', ''); continue }
        const [a, b] = recapWeekCells(r, v, w, opts)
        cells.push(cell(a), cell(b))
      }
      let totNb = '', totTm = ''
      if (!blank && report) [totNb, totTm] = recapMonthTotals(r, rowTotals(report, r.id), opts)
      body.push([
        { content: r.parent ? '' : String(r.num), styles: { halign: 'center' } },
        label,
        ...cells.map((c) => ({ content: c, styles: { halign: 'center' } })),
        { content: totNb, styles: { halign: 'center', fontStyle: 'bold', fillColor: [252, 247, 232] } },
        { content: totTm, styles: { halign: 'center', fontStyle: 'bold', fillColor: [252, 247, 232] } },
      ])
    }
  })

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 2,
    margin: { left: M, right: M, bottom: 14 },
    head,
    body,
    theme: 'grid',
    styles: { fontSize: 7, cellPadding: 0.75, lineColor: [190, 202, 220], lineWidth: 0.15, textColor: INK, valign: 'middle' },
    headStyles: { fillColor: BLUE, textColor: 255, fontStyle: 'bold', fontSize: 7, lineColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: 7 },
      1: { cellWidth: 47 },
      ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 2, { cellWidth: 13 }])),
      10: { cellWidth: 12 },
      11: { cellWidth: 18 },
    },
  })

  // ---- Légende
  let y = doc.lastAutoTable.finalY + 3
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(6.8)
  doc.setTextColor(100, 110, 125)
  const legend = includeAmounts
    ? `Les deux colonnes de chaque semaine dépendent de la rubrique (heures et minutes, chapitres, sorties d'évangélisation, livres, durées de jeûne…) · Dons : 2e colonne = montant (${devise}).`
    : "Les deux colonnes de chaque semaine dépendent de la rubrique (heures et minutes, chapitres, sorties d'évangélisation, livres, durées de jeûne…) · Dons : montants non inclus (confidentiels)."
  doc.text(legend, M, y)
  y += 4

  // ---- Zones de texte
  const pageH = doc.internal.pageSize.getHeight()
  const box = (title, text, minH) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    const lines = doc.splitTextToSize(text || '', W - 2 * M - 4)
    const h = Math.max(minH, lines.length * 3.6 + 8)
    if (y + h > pageH - 14) { doc.addPage(); y = 14 }
    doc.setDrawColor(190, 202, 220)
    doc.setLineWidth(0.2)
    doc.roundedRect(M, y, W - 2 * M, h, 1.5, 1.5)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(...BLUE)
    doc.text(title, M + 2, y + 4.5)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...INK)
    doc.text(lines, M + 2, y + 9)
    y += h + 3
  }
  box('Informations spéciales', blank ? '' : report?.infosSpeciales, 14)
  box('Besoin de prière (confidentiel)', blank ? '' : report?.besoinPriere, 14)

  // ---- Signatures
  if (y + 7 > pageH - 10) { doc.addPage(); y = 14 }
  doc.setFontSize(8)
  doc.setTextColor(...INK)
  doc.text('Signature du disciple :', M, y + 4)
  doc.text('Visa du faiseur de disciple :', W / 2 + 5, y + 4)
  doc.setDrawColor(160)
  doc.line(M + 32, y + 4.5, W / 2 - 5, y + 4.5)
  doc.line(W / 2 + 44, y + 4.5, W - M, y + 4.5)

  // ---- Pied de page
  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.5)
    doc.setTextColor(130, 138, 150)
    const gen = new Date().toLocaleDateString('fr-FR')
    doc.text(`Mon Parcours Spirituel · Document personnel et confidentiel · Généré le ${gen}`, M, pageH - 6)
    doc.text(`Page ${i} / ${n}`, W - M, pageH - 6, { align: 'right' })
  }
  return doc
}

/** Génère et télécharge le PDF. Renvoie le nom du fichier, ou null si le visiteur a refusé. */
export async function downloadPdf(report, opts = {}) {
  const doc = buildPdf(report, opts)
  const name = opts.blank ? 'Fiche_mensuelle_vierge.pdf' : fileName(report)
  const status = await saveFile(name, doc.output('blob'))
  return status === 'saved' ? name : null
}

export function pdfBlobUrl(report, opts = {}) {
  const doc = buildPdf(report, opts)
  return URL.createObjectURL(doc.output('blob'))
}
