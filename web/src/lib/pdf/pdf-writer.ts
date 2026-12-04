import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib'

/** Couleurs de la charte ANABO. */
export const INK = rgb(0x13 / 255, 0x30 / 255, 0x2a / 255)
export const ACCENT = rgb(0xd2 / 255, 0x54 / 255, 0x0f / 255)
export const MUTED = rgb(0.42, 0.45, 0.5)
export const LIGHT = rgb(0.96, 0.95, 0.92)
export const LINE = rgb(0.85, 0.86, 0.88)
export const WHITE = rgb(1, 1, 1)

const A4 = { width: 595.28, height: 841.89 }
const MARGIN = 48

/**
 * Petit moteur de mise en page pour des documents A4 (devis, reçus, confirmation).
 * Polices standard (Helvetica, encodage WinAnsi) : accents français et italiens, €, « » et ’ pris en charge ;
 * les autres caractères sont remplacés ou retirés pour ne jamais faire échouer la génération.
 */
export class PdfWriter {
  doc!: PDFDocument
  page!: PDFPage
  font!: PDFFont
  bold!: PDFFont
  italic!: PDFFont
  y = 0
  private charset = new Set<number>()
  private headerText = ''
  private footerLines: string[] = []

  static async create(opts: { title: string; header: string; footer: string[] }) {
    const w = new PdfWriter()
    w.doc = await PDFDocument.create()
    w.doc.setTitle(opts.title)
    w.doc.setAuthor('ANABO Roadtrip Madagascar')
    w.doc.setCreator('roadtrip.anabo.mg')
    w.font = await w.doc.embedFont(StandardFonts.Helvetica)
    w.bold = await w.doc.embedFont(StandardFonts.HelveticaBold)
    w.italic = await w.doc.embedFont(StandardFonts.HelveticaOblique)
    w.charset = new Set(w.font.getCharacterSet())
    w.headerText = opts.header
    w.footerLines = opts.footer
    w.newPage()
    return w
  }

  get width() {
    return A4.width - MARGIN * 2
  }

  /** Remplace ou retire les caractères que la police standard ne sait pas dessiner. */
  clean(text: string) {
    const replaced = String(text ?? '')
      .replace(/[    ]/g, ' ')
      .replace(/→/g, '->')
      .replace(/←/g, '<-')
      .replace(/[≈]/g, '~')
      .replace(/[✓✔]/g, 'v')
      .replace(/\r/g, '')
    let out = ''
    for (const ch of replaced) {
      const code = ch.codePointAt(0) || 0
      if (ch === '\n' || this.charset.has(code)) out += ch
      else if (/\p{L}/u.test(ch)) out += ch.normalize('NFD').replace(/[̀-ͯ]/g, '').split('').filter((c) => this.charset.has(c.codePointAt(0) || 0)).join('')
    }
    return out
  }

  newPage() {
    this.page = this.doc.addPage([A4.width, A4.height])
    // Bandeau supérieur
    this.page.drawRectangle({ x: 0, y: A4.height - 64, width: A4.width, height: 64, color: INK })
    this.page.drawRectangle({ x: 0, y: A4.height - 68, width: A4.width, height: 4, color: ACCENT })
    this.page.drawText('ANABO ROADTRIP MADAGASCAR', { x: MARGIN, y: A4.height - 34, size: 14, font: this.bold, color: WHITE })
    this.page.drawText(this.clean('Your trip, your way!'), { x: MARGIN, y: A4.height - 50, size: 9, font: this.italic, color: rgb(0.97, 0.6, 0.36) })
    const h = this.clean(this.headerText)
    this.page.drawText(h, { x: A4.width - MARGIN - this.bold.widthOfTextAtSize(h, 11), y: A4.height - 40, size: 11, font: this.bold, color: WHITE })
    this.y = A4.height - 96
  }

  ensure(space: number) {
    if (this.y - space < MARGIN + 46) this.newPage()
  }

  gap(h = 10) {
    this.y -= h
  }

  /** Découpe un texte en lignes tenant dans la largeur donnée. */
  wrap(text: string, size: number, font: PDFFont, width = this.width) {
    const lines: string[] = []
    for (const paragraph of this.clean(text).split('\n')) {
      if (!paragraph.trim()) {
        lines.push('')
        continue
      }
      let line = ''
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word
        if (font.widthOfTextAtSize(candidate, size) <= width) line = candidate
        else {
          if (line) lines.push(line)
          // Mot plus long que la ligne : coupé
          let rest = word
          while (font.widthOfTextAtSize(rest, size) > width && rest.length > 1) {
            let cut = rest.length - 1
            while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--
            lines.push(rest.slice(0, cut))
            rest = rest.slice(cut)
          }
          line = rest
        }
      }
      lines.push(line)
    }
    return lines
  }

  text(text: string, opts: { size?: number; font?: PDFFont; color?: RGB; x?: number; width?: number; lineGap?: number } = {}) {
    const size = opts.size ?? 10
    const font = opts.font ?? this.font
    const x = opts.x ?? MARGIN
    const lineHeight = size * 1.35 + (opts.lineGap ?? 0)
    for (const line of this.wrap(text, size, font, opts.width ?? this.width - (x - MARGIN))) {
      this.ensure(lineHeight)
      this.y -= lineHeight
      if (line) this.page.drawText(line, { x, y: this.y + size * 0.25, size, font, color: opts.color ?? INK })
    }
  }

  title(text: string, sub?: string) {
    this.ensure(48)
    this.text(text, { size: 20, font: this.bold })
    if (sub) this.text(sub, { size: 10, color: MUTED })
    this.gap(8)
  }

  section(text: string) {
    this.ensure(40)
    this.gap(10)
    this.text(text.toUpperCase(), { size: 9.5, font: this.bold, color: ACCENT })
    this.page.drawLine({ start: { x: MARGIN, y: this.y - 3 }, end: { x: MARGIN + this.width, y: this.y - 3 }, thickness: 0.6, color: LINE })
    this.gap(8)
  }

  /** Lignes « libellé : valeur » sur deux colonnes. */
  rows(items: [string, string | null | undefined][], labelWidth = 150) {
    for (const [label, value] of items) {
      if (value === null || value === undefined || value === '') continue
      const lines = this.wrap(value, 10, this.font, this.width - labelWidth)
      const h = lines.length * 13.5 + 2
      this.ensure(h)
      const top = this.y
      this.page.drawText(this.clean(label), { x: MARGIN, y: top - 11, size: 9.5, font: this.font, color: MUTED })
      lines.forEach((line, i) => this.page.drawText(line, { x: MARGIN + labelWidth, y: top - 11 - i * 13.5, size: 10, font: this.font, color: INK }))
      this.y = top - h
    }
  }

  /** Encadré des montants (fond crème), la dernière ligne mise en avant. */
  amounts(items: [string, string, ('strong' | 'accent')?][]) {
    const h = items.length * 20 + 16
    this.ensure(h + 6)
    const top = this.y
    this.page.drawRectangle({ x: MARGIN, y: top - h, width: this.width, height: h, color: LIGHT })
    items.forEach(([label, value, style], i) => {
      const y = top - 24 - i * 20
      const font = style ? this.bold : this.font
      const color = style === 'accent' ? ACCENT : INK
      const size = style ? 11.5 : 10.5
      const l = this.clean(label)
      const v = this.clean(value)
      this.page.drawText(l, { x: MARGIN + 14, y, size, font, color })
      this.page.drawText(v, { x: MARGIN + this.width - 14 - font.widthOfTextAtSize(v, size), y, size, font, color })
    })
    this.y = top - h - 6
  }

  /** Encadré de note (filet orange à gauche). */
  note(text: string, opts: { size?: number } = {}) {
    const size = opts.size ?? 9
    const lines = this.wrap(text, size, this.font, this.width - 22)
    const h = lines.length * (size * 1.4) + 14
    this.ensure(h + 6)
    const top = this.y
    this.page.drawRectangle({ x: MARGIN, y: top - h, width: 3, height: h, color: ACCENT })
    this.page.drawRectangle({ x: MARGIN + 3, y: top - h, width: this.width - 3, height: h, color: rgb(0.995, 0.96, 0.93) })
    lines.forEach((line, i) => this.page.drawText(line, { x: MARGIN + 13, y: top - 7 - size - i * size * 1.4, size, font: this.font, color: INK }))
    this.y = top - h - 6
  }

  /** Mention « ANNULÉ » en travers de toutes les pages. */
  stamp(text: string) {
    for (const page of this.doc.getPages()) {
      page.drawText(this.clean(text), { x: 150, y: 380, size: 72, font: this.bold, color: rgb(0.85, 0.15, 0.1), opacity: 0.18, rotate: degrees(30) })
    }
  }

  async finish() {
    const pages = this.doc.getPages()
    pages.forEach((page, i) => {
      page.drawLine({ start: { x: MARGIN, y: 54 }, end: { x: A4.width - MARGIN, y: 54 }, thickness: 0.6, color: LINE })
      this.footerLines.forEach((line, j) => {
        const t = this.clean(line)
        page.drawText(t, { x: MARGIN, y: 42 - j * 10, size: 7.5, font: this.font, color: MUTED })
      })
      const n = `${i + 1} / ${pages.length}`
      page.drawText(n, { x: A4.width - MARGIN - this.font.widthOfTextAtSize(n, 8), y: 42, size: 8, font: this.font, color: MUTED })
    })
    return Buffer.from(await this.doc.save())
  }
}
