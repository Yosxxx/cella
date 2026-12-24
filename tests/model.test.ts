import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { readSheet } from 'read-excel-file/node'
import writeXlsxFile from 'write-excel-file/node'
import { csvCell, parseCsv, parseTable, templateRows, toCsv } from '../src/lib/csv.ts'
import { parseValue, stepValue } from '../src/model/step.ts'
import { weightsJson, weightsRows } from '../src/model/weights.ts'
import { bandOf, formatPercent } from '../src/model/bands.ts'
import { FEATURES, probability } from '../src/model/model.ts'

const lines = readFileSync(new URL('../training/breast-cancer.csv', import.meta.url), 'utf8')
  .trim()
  .split(/\r?\n/)
const rows = lines.slice(1).map((line) => {
  const [, diagnosis, ...values] = line.split(',')
  return { malignant: diagnosis === 'M', values: values.slice(0, 30).map(Number) }
})

/** numpy's RandomState(42).permutation, which train_test_split(random_state=42) uses. */
function numpyPermutation(seed: number, n: number) {
  const s = [seed >>> 0]
  for (let i = 1; i < 624; i++) s.push((Math.imul(1812433253, s[i - 1] ^ (s[i - 1] >>> 30)) + i) >>> 0)
  let at = 624
  const next = () => {
    if (at >= 624) {
      for (let k = 0; k < 624; k++) {
        const y = (s[k] & 0x80000000) | (s[(k + 1) % 624] & 0x7fffffff)
        s[k] = (s[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0)) >>> 0
      }
      at = 0
    }
    let y = s[at++]
    y ^= y >>> 11
    y ^= (y << 7) & 0x9d2c5680
    y ^= (y << 15) & 0xefc60000
    return (y ^ (y >>> 18)) >>> 0
  }
  const order = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const mask = 2 ** (32 - Math.clz32(i)) - 1
    let j = next() & mask
    while (j > i) j = next() & mask
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

test('reproduces the confusion matrix of the notebook on its 171 test cases', () => {
  const matrix = [
    [0, 0],
    [0, 0],
  ]
  for (const i of numpyPermutation(42, rows.length).slice(0, 171)) {
    matrix[Number(rows[i].malignant)][Number(probability(rows[i].values) >= 0.5)]++
  }
  assert.deepEqual(matrix, [
    [106, 2],
    [1, 62],
  ])
})

test('puts the sample rows in their bands', () => {
  assert.equal(bandOf(probability(rows[224].values)).key, 'normal')
  assert.equal(bandOf(probability(rows[86].values)).key, 'likely')
  assert.equal(bandOf(probability(rows[172].values)).key, 'high')
})

test('band edges and percent formatting', () => {
  assert.deepEqual(
    [0, 0.35, 0.65, 0.9, 1].map((p) => bandOf(p).key),
    ['normal', 'uncertain', 'likely', 'high', 'high'],
  )
  assert.deepEqual([0.00001, 0.836, 0.99999].map(formatPercent), ['<0.1%', '83.6%', '>99.9%'])
})

test('reads a dataset row from CSV and rejects bad files', () => {
  const file = `${lines[0]}\r\n${lines[1]}`
  assert.deepEqual(parseCsv(file), { id: '842302', values: rows[0].values })
  assert.throws(() => parseCsv('radius_mean\n1'), /Missing 29 of 30/)
  assert.throws(() => parseCsv(`${FEATURES.join(',')}\n`), /at least one row/)
  assert.throws(() => parseCsv(`${FEATURES.join(',')}\n${'x,'.repeat(29)}x`), /not a positive number/)
})

test('reads CSV files saved by Excel in regions with a decimal comma', () => {
  const table = (separator: string, decimal: string) =>
    [
      ['id', ...FEATURES],
      ['P-1', ...rows[0].values.map((value) => String(value).replace('.', decimal))],
    ]
      .map((row) => row.join(separator))
      .join('\r\n')
  const expected = { id: 'P-1', values: rows[0].values }

  assert.deepEqual(parseCsv(table(';', ',')), expected)
  assert.deepEqual(parseCsv(table(';', '.')), expected)
  assert.deepEqual(parseCsv(table('\t', ',')), expected)
  assert.deepEqual(parseCsv(table(',', '.')), expected)
})

test('rejects numbers that could be read two ways', () => {
  const row = (first: string, second: string, rest: string) => [first, second, ...Array(28).fill(rest)]

  const mixed = `${FEATURES.join(';')}\n${row('1.234', '14,48', '1').join(';')}`
  assert.throws(() => parseCsv(mixed), /mixes decimal commas and points/)

  const thousands = `${FEATURES.join(',')}\n${row('"1,234"', '2', '1').join(',')}`
  assert.throws(() => parseCsv(thousands), /not a positive number/)
})

test('the downloadable template is readable once filled in', () => {
  const template = toCsv(templateRows())
  const [header, blank] = template.split('\r\n')
  assert.equal(blank.split(',').length, header.split(',').length)
  assert.throws(() => parseCsv(template), /is empty/)
  const filled = `${header}\r\nP-1,${rows[0].values.join(',')}`
  assert.deepEqual(parseCsv(filled), { id: 'P-1', values: rows[0].values })
})

test('exported cells cannot run as spreadsheet formulas', () => {
  assert.equal(csvCell('=1+1'), `"'=1+1"`)
  assert.equal(csvCell('a "b"'), '"a ""b"""')
  assert.equal(csvCell(-2), '"-2"')
})

test('the shipped statistics agree with the model', () => {
  const stats = JSON.parse(readFileSync(new URL('../src/model/stats.json', import.meta.url), 'utf8'))
  assert.deepEqual([stats.tn, stats.fp, stats.fn, stats.tp], [106, 2, 1, 62])
})

test('the area under the ROC curve is 0.998', () => {
  const cases = numpyPermutation(42, rows.length)
    .slice(0, 171)
    .map((i) => ({ p: probability(rows[i].values), malignant: rows[i].malignant }))
  const malignant = cases.filter((c) => c.malignant)
  const benign = cases.filter((c) => !c.malignant)
  // The chance that a random malignant case scores higher than a random benign one.
  const higher = malignant.flatMap((m) => benign.filter((b) => m.p > b.p)).length
  assert.equal((higher / (malignant.length * benign.length)).toFixed(3), '0.998')
})

test('higher bands hold more malignant test cases', () => {
  const cases = numpyPermutation(42, rows.length)
    .slice(0, 171)
    .map((i) => ({ band: bandOf(probability(rows[i].values)).key, malignant: rows[i].malignant }))
  const malignantOfTotal = (key: string) => {
    const inBand = cases.filter((c) => c.band === key)
    return [inBand.filter((c) => c.malignant).length, inBand.length]
  }
  assert.deepEqual(malignantOfTotal('normal'), [1, 106])
  assert.deepEqual(malignantOfTotal('uncertain'), [2, 4])
  assert.deepEqual(malignantOfTotal('likely'), [3, 4])
  assert.deepEqual(malignantOfTotal('high'), [57, 57])
})

test('typed text is read as a number or rejected', () => {
  assert.equal(parseValue(' 14,5 '), 14.5)
  assert.equal(parseValue('0'), 0)
  for (const text of ['', '  ', 'abc', '-1', '1,2,3']) assert.equal(parseValue(text), null)
})

test('quoted CSV cells keep their commas and quotes', () => {
  const file = `${toCsv([['id', ...FEATURES], ['a, "b"', ...rows[0].values]])}\r\n`
  assert.deepEqual(parseCsv(file), { id: 'a, "b"', values: rows[0].values })
})

test('the random cases are the dataset rows', () => {
  const cases = JSON.parse(readFileSync(new URL('../src/model/cases.json', import.meta.url), 'utf8'))
  assert.equal(cases.length, rows.length)
  for (const [row, malignant, ...values] of cases) {
    assert.equal(Boolean(malignant), rows[row].malignant)
    assert.deepEqual(values, rows[row].values)
  }
})

test('arrow buttons change the last digit', () => {
  assert.equal(stepValue('14.48', 0, 1), '14.49')
  assert.equal(stepValue('0.4204', 10, -1), '0.4203')
  assert.equal(stepValue('1102', 23, 1), '1103')
  assert.equal(stepValue('9.99', 0, 1), '10.00')
  assert.equal(stepValue('14,5', 0, 1), '14.6')
  assert.equal(stepValue('0', 6, -1), '0.00000')
  // An empty field starts at the training average.
  assert.match(stepValue('', 0, 1), /^14\.\d+$/)
})

test('an Excel file round-trips into the same measurements', async () => {
  const filled = templateRows()
  filled[1] = ['=1+1', ...rows[0].values.map(String)]
  const data = filled.map((row, r) =>
    row.map((value, c) => (r > 0 && c > 0 ? { value: Number(value), type: Number } : { value, type: String })),
  )
  const file = await writeXlsxFile(data).toBuffer()
  const read = await readSheet(file)
  const table = read.map((row) => row.map((cell) => (cell == null ? '' : String(cell))))
  assert.deepEqual(parseTable(table), { id: '=1+1', values: rows[0].values })
})

test('the downloaded weights reproduce the app scores', () => {
  const file = JSON.parse(weightsJson())
  const [header, ...table] = weightsRows()
  assert.equal(header.length, 4)
  assert.deepEqual(table.map((row) => row[0]), [...FEATURES, 'intercept'])
  for (const i of [224, 86, 172]) {
    const z = rows[i].values.reduce(
      (sum, x, f) => sum + (file.coef[f] * (x - file.mean[f])) / file.scale[f],
      file.intercept,
    )
    assert.equal(1 / (1 + Math.exp(-z)), probability(rows[i].values))
  }
})
