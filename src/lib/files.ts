import { parseCsv, parseTable, type Cell } from './csv'

// The Excel libraries are only downloaded when someone actually uses an .xlsx file.

const MAX_FILE_SIZE = 5_000_000

/** Reads the measurements from a CSV or Excel file. */
export async function readMeasurements(file: File) {
  if (file.size > MAX_FILE_SIZE) throw new Error('The file is larger than 5 MB.')

  const isExcel = file.name.toLowerCase().endsWith('.xlsx')
  if (!isExcel) return parseCsv(await file.text())

  const { readSheet } = await import('read-excel-file/browser')
  const rows = await readSheet(file).catch(() => {
    throw new Error('That Excel file could not be read. Save it again as .xlsx and retry.')
  })
  return parseTable(rows.map((row) => row.map((cell) => String(cell ?? ''))))
}

/** Text stays text in .xlsx, so an ID such as "=1+1" is never run as a formula. */
export async function downloadXlsx(filename: string, rows: Cell[][]) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')

  const sheet = rows.map((row, rowIndex) => {
    const isHeader = rowIndex === 0
    return row.map((value) => {
      if (value === '') return null
      if (typeof value === 'number') return { value, type: Number }
      return { value, type: String, fontWeight: isHeader ? ('bold' as const) : undefined }
    })
  })

  await writeXlsxFile(sheet).toFile(filename)
}
