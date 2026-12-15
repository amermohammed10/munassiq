// يبني ملف Word حقيقيًا (docx) لجدول عربي من اليمين إلى اليسار، بلا مكتبات خارجية
// ملاحظة: في الفقرة العربية (bidi) تعني left بداية السطر، أي اليمين
const enc = new TextEncoder()
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }

/** ملف zip بلا ضغط: يكفي لملف Word ويبقي الكود صغيرًا */
function zip(files) {
  const parts = [], central = []
  let offset = 0
  for (const [name, text] of files) {
    const data = enc.encode(text), nm = enc.encode(name), crc = crc32(data)
    const head = new DataView(new ArrayBuffer(30))
    ;[[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, nm.length, 2], [28, 0, 2]]
      .forEach(([o, v, n]) => (n === 4 ? head.setUint32(o, v, true) : head.setUint16(o, v, true)))
    const cd = new DataView(new ArrayBuffer(46))
    ;[[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, nm.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, offset, 4]]
      .forEach(([o, v, n]) => (n === 4 ? cd.setUint32(o, v, true) : cd.setUint16(o, v, true)))
    parts.push(head, nm, data); central.push(cd, nm)
    offset += 30 + nm.length + data.length
  }
  const size = central.reduce((n, x) => n + x.byteLength, 0), end = new DataView(new ArrayBuffer(22))
  ;[[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, offset, 4]].forEach(([o, v, n]) => (n === 4 ? end.setUint32(o, v, true) : end.setUint16(o, v, true)))
  return new Blob([...parts, ...central, end], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}

const run = (t, { b, color, size = 22 } = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${b ? '<w:b/><w:bCs/>' : ''}${color ? `<w:color w:val="${color}"/>` : ''}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/><w:rtl/></w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`
const para = (t, o = {}) => `<w:p><w:pPr><w:bidi/><w:jc w:val="${o.jc || 'left'}"/><w:spacing w:after="${o.after ?? 120}"/></w:pPr>${run(t, o)}</w:p>`
const cell = (t, w, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : ''}<w:vAlign w:val="center"/></w:tcPr>${para(t, { ...o, jc: o.jc || 'center', after: 40 })}</w:tc>`

/**
 * @param {{title: string, subtitle?: string, columns: [string, number][], rows: string[][], note?: string}} doc
 * عرض الأعمدة بوحدة twip، ومجموعها يملأ صفحة A4 أفقية (15038)
 */
export function buildDocx({ title, subtitle, columns, rows, note }) {
  const border = (s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="B9C9C3"/>`
  const table = `<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="${columns.reduce((n, c) => n + c[1], 0)}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr>`
    + `<w:tblGrid>${columns.map(([, w]) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`
    + `<w:tr><w:trPr><w:tblHeader/></w:trPr>${columns.map(([h, w]) => cell(h, w, { b: true, color: 'FFFFFF', fill: '0F5E4E' })).join('')}</w:tr>`
    + rows.map((r, i) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((t, k) => cell(t, columns[k][1], { fill: i % 2 ? 'F1F6F4' : null })).join('')}</w:tr>`).join('')
    + '</w:tbl>'
  const body = para(title, { b: true, size: 32, color: '0F5E4E', jc: 'center' }) + (subtitle ? para(subtitle, { color: '55645F', jc: 'center', after: 240 }) : '') + table + (note ? para(note, { size: 18, color: '55645F' }) : '')
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="900" w:right="900" w:bottom="900" w:left="900" w:header="450" w:footer="450" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>`
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', document],
  ])
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
