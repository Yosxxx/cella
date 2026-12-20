import { useSyncExternalStore } from 'react'
import { bandOf } from '@/model/bands'
import { FEATURES, probability } from '@/model/model'
import samples from '@/model/samples.json'
import { csvCell, downloadCsv } from './csv'
import { downloadXlsx } from './files'

export type Check = { id: string; patient: string; at: number; values: number[] }

const KEY = 'cella:history'
const listeners = new Set<() => void>()

function isCheck(item: unknown): item is Check {
  const c = item as Check
  return (
    typeof c?.id === 'string' &&
    typeof c.patient === 'string' &&
    Number.isFinite(c.at) &&
    Array.isArray(c.values) &&
    c.values.length === FEATURES.length &&
    c.values.every((v) => Number.isFinite(v))
  )
}

function load(): Check[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(stored) ? stored.filter(isCheck) : []
  } catch {
    return []
  }
}

let checks = load()

function save(next: Check[]) {
  checks = next.toSorted((a, b) => b.at - a.at)
  try {
    localStorage.setItem(KEY, JSON.stringify(checks))
  } catch {
    // Storage is full or blocked: keep the list for this visit only.
  }
  listeners.forEach((listener) => listener())
}

window.addEventListener('storage', (event) => {
  if (event.key !== KEY) return
  checks = load()
  listeners.forEach((listener) => listener())
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useHistory = () => useSyncExternalStore(subscribe, () => checks)

/** Running the same inputs twice in a row refreshes the entry instead of adding another. */
export function addCheck(patient: string, values: number[]) {
  const [latest, ...rest] = checks
  const repeat = latest?.patient === patient && latest.values.every((v, i) => v === values[i])
  const check = { id: repeat ? latest.id : crypto.randomUUID(), patient, at: Date.now(), values }
  save([check, ...(repeat ? rest : checks)])
}

export const clearHistory = () => save([])

export function addExamples() {
  const hours = [4, 5, 21, 26, 46, 52, 71, 75]
  save([
    ...samples.map((sample, i) => ({
      id: crypto.randomUUID(),
      patient: sampleId(sample.row),
      at: Date.now() - hours[i] * 3_600_000,
      values: sample.values,
    })),
    ...checks,
  ])
}

export const sampleId = (row: number) => `SAMPLE-${String(row).padStart(3, '0')}`

function historyRows(items: Check[]): (string | number)[][] {
  const header = ['time', 'patient_id', 'probability', 'band', ...FEATURES]
  const lines = items.map((c) => {
    const p = probability(c.values)
    return [new Date(c.at).toISOString(), c.patient, Number(p.toFixed(4)), bandOf(p).name, ...c.values]
  })
  return [header, ...lines]
}

export function exportHistory(items: Check[], format: 'csv' | 'xlsx') {
  const rows = historyRows(items)
  if (format === 'xlsx') return downloadXlsx('cella-history.xlsx', rows)
  downloadCsv('cella-history.csv', rows.map((row) => row.map(csvCell).join(',')).join('\r\n'))
}
