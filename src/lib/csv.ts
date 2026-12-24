import { FEATURES } from '../model/model.ts'

export type Cell = string | number

/** What can stand between cells. Excel writes semicolons in regions that use a decimal comma. */
const SEPARATORS = [',', ';', '\t']

/** The separator that appears most often in the header. */
function findSeparator(header: string) {
  const count = (separator: string) => header.split(separator).length
  return SEPARATORS.reduce((best, separator) => (count(separator) > count(best) ? separator : best))
}

/** Splits one CSV line into cells. Quoted cells may contain separators and doubled quotes. */
function splitLine(line: string, separator: string) {
  const cells: string[] = []
  let cell = ''
  let insideQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    const isDoubledQuote = insideQuotes && char === '"' && line[i + 1] === '"'

    if (isDoubledQuote) {
      cell += '"'
      i++ // Skip the second quote of the pair.
    } else if (char === '"') {
      insideQuotes = !insideQuotes
    } else if (char === separator && !insideQuotes) {
      cells.push(cell)
      cell = ''
    } else {
      cell += char
    }
  }

  cells.push(cell)
  return cells
}

/**
 * Reads the first filled row under a header that uses the dataset's column names.
 * With `allowDecimalComma`, numbers may be written as 14,48 instead of 14.48.
 */
export function parseTable(rows: string[][], allowDecimalComma = false): { id: string; values: number[] } {
  const filledRows = rows
    .map((row) => row.map((cell) => cell.trim()))
    .filter((row) => row.length > 1 || row[0])

  const [header, cells] = filledRows
  if (!header || !cells) {
    throw new Error('The file needs a header row and at least one row of values.')
  }

  const missing = FEATURES.filter((name) => !header.includes(name))
  if (missing.length > 0) {
    throw new Error(`Missing ${missing.length} of 30 columns, for example “${missing[0]}”.`)
  }

  const numberCells = FEATURES.map((name) => cells[header.indexOf(name)] ?? '')
  const hasDecimalComma = allowDecimalComma && numberCells.some((cell) => cell.includes(','))
  if (hasDecimalComma && numberCells.some((cell) => cell.includes('.'))) {
    // 1.234 could mean 1234 or 1.234 here, so ask instead of guessing.
    throw new Error('The file mixes decimal commas and points. Use only one of them.')
  }

  const values = FEATURES.map((name, i) => {
    const cell = numberCells[i]
    if (!cell) throw new Error(`Column “${name}” is empty.`)

    const value = Number(hasDecimalComma ? cell.replace(',', '.') : cell)
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Column “${name}” is not a positive number.`)
    }
    return value
  })

  const id = cells[header.indexOf('id')] ?? ''
  return { id, values }
}

export function parseCsv(text: string) {
  const withoutByteOrderMark = text.replace(/^\uFEFF/, '')
  const lines = withoutByteOrderMark.split(/\r?\n/).filter((line) => line.trim())
  const separator = findSeparator(lines[0] ?? '')
  const rows = lines.map((line) => splitLine(line, separator))

  // Between commas, "1,234" is more likely 1234 than 1.234, so it stays an error there.
  const allowDecimalComma = separator !== ','
  return parseTable(rows, allowDecimalComma)
}

/** A header row and one empty row to fill in, in the layout the import reads. */
export function templateRows(): string[][] {
  const header = ['id', ...FEATURES]
  const emptyRow = header.map(() => '')
  return [header, emptyRow]
}

/** Quotes a cell, and stops spreadsheet apps from running it as a formula. */
export function csvCell(value: Cell) {
  const looksLikeFormula = typeof value === 'string' && /^[=+\-@\t\r]/.test(value)
  const text = looksLikeFormula ? `'${value}` : String(value)
  return `"${text.replaceAll('"', '""')}"`
}

export function toCsv(rows: Cell[][]) {
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
}

export function downloadUrl(filename: string, url: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
}

export function downloadText(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  downloadUrl(filename, url)
  URL.revokeObjectURL(url)
}

export function downloadCsv(filename: string, rows: Cell[][]) {
  downloadText(filename, toCsv(rows), 'text/csv')
}
