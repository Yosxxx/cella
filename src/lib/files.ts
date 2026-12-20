import { parseMeasurements, parseTable } from './csv'

// The Excel libraries are only downloaded when someone actually uses an .xlsx file.

export async function readMeasurements(file: File) {
  if (file.size > 5_000_000) throw new Error('The file is larger than 5 MB.')
  if (!/\.xlsx$/i.test(file.name)) return parseMeasurements(await file.text())
  const { readSheet } = await import('read-excel-file/browser')
  const rows = await readSheet(file).catch(() => {
    throw new Error('That Excel file could not be read. Save it again as .xlsx and retry.')
  })
  return parseTable(rows.map((row) => row.map((cell) => (cell == null ? '' : String(cell)))))
}

/** Text stays text in .xlsx, so an ID such as "=1+1" is never run as a formula. */
export async function downloadXlsx(filename: string, rows: (string | number)[][]) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  const data = rows.map((row, r) =>
    row.map((value) => {
      if (value === '') return null
      return typeof value === 'number'
        ? { value, type: Number }
        : { value, type: String, fontWeight: r === 0 ? ('bold' as const) : undefined }
    }),
  )
  await writeXlsxFile(data).toFile(filename)
}
