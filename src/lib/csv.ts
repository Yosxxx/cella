import { FEATURES } from '../model/model.ts'

function splitLine(line: string) {
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') cell += line[++i]
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') {
      cells.push(cell)
      cell = ''
    } else cell += c
  }
  cells.push(cell)
  return cells
}

/** Reads the first filled row under a header that uses the dataset's column names. */
export function parseTable(rows: string[][]): { id: string; values: number[] } {
  const [header, cells] = rows
    .map((row) => row.map((cell) => cell.trim()))
    .filter((row) => row.length > 1 || row[0])
  if (!header || !cells) throw new Error('The file needs a header row and at least one row of values.')
  const missing = FEATURES.filter((name) => !header.includes(name))
  if (missing.length) {
    throw new Error(`Missing ${missing.length} of 30 columns, for example “${missing[0]}”.`)
  }
  const values = FEATURES.map((name) => {
    const cell = cells[header.indexOf(name)]
    if (!cell) throw new Error(`Column “${name}” is empty.`)
    const value = Number(cell)
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Column “${name}” is not a positive number.`)
    }
    return value
  })
  return { id: cells[header.indexOf('id')] ?? '', values }
}

export const parseMeasurements = (text: string) =>
  parseTable(
    text
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map(splitLine),
  )

/** A header row and one empty row to fill in, in the layout the import reads. */
export const templateRows = (): string[][] => [['id', ...FEATURES], Array(FEATURES.length + 1).fill('')]

/** Quotes a cell, and stops spreadsheet apps from running it as a formula. */
export function csvCell(value: string | number) {
  let text = String(value)
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}

export const csvTemplate = () => templateRows().map((row) => row.join(',')).join('\r\n') + '\r\n'

export function downloadText(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  Object.assign(document.createElement('a'), { href: url, download: filename }).click()
  URL.revokeObjectURL(url)
}

export const downloadCsv = (filename: string, text: string) => downloadText(filename, text, 'text/csv')
