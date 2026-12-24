import { useSyncExternalStore } from 'react'
import { downloadCsv, type Cell } from './csv'
import { downloadXlsx } from './files'
import { bandOf } from '@/model/bands'
import { FEATURES, probability } from '@/model/model'
import samples from '@/model/samples.json'

export type Check = {
  id: string
  patient: string
  /** When it was run, in milliseconds. */
  at: number
  values: number[]
}

const KEY = 'cella:history'
const HOUR = 3_600_000

/** How many hours ago each example record was run. */
const EXAMPLE_AGES = [4, 5, 21, 26, 46, 52, 71, 75]

function isCheck(item: unknown): item is Check {
  const check = item as Check | null
  return (
    typeof check?.id === 'string' &&
    typeof check.patient === 'string' &&
    Number.isFinite(check.at) &&
    Array.isArray(check.values) &&
    check.values.length === FEATURES.length &&
    check.values.every((value) => Number.isFinite(value))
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
const listeners = new Set<() => void>()

function notify() {
  listeners.forEach((listener) => listener())
}

function save(next: Check[]) {
  checks = next.toSorted((a, b) => b.at - a.at)
  try {
    localStorage.setItem(KEY, JSON.stringify(checks))
  } catch {
    // Storage is full or blocked: keep the list for this visit only.
  }
  notify()
}

// Another tab changed the history, or cleared all storage (the key is null).
window.addEventListener('storage', (event) => {
  if (event.key !== KEY && event.key !== null) return
  checks = load()
  notify()
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useHistory = () => useSyncExternalStore(subscribe, () => checks)

/** Running the same inputs twice in a row refreshes the entry instead of adding another. */
export function addCheck(patient: string, values: number[]) {
  const [latest, ...older] = checks
  const isRepeat = latest?.patient === patient && latest.values.every((value, i) => value === values[i])

  if (isRepeat) {
    save([{ ...latest, at: Date.now() }, ...older])
  } else {
    save([{ id: crypto.randomUUID(), patient, at: Date.now(), values }, ...checks])
  }
}

export function clearHistory() {
  save([])
}

export function addExamples() {
  const examples = samples.map((sample, i) => ({
    id: crypto.randomUUID(),
    patient: sampleId(sample.row),
    at: Date.now() - EXAMPLE_AGES[i] * HOUR,
    values: sample.values,
  }))
  save([...examples, ...checks])
}

/** The anonymous patient ID given to a dataset row, such as SAMPLE-086. */
export function sampleId(row: number) {
  return `SAMPLE-${String(row).padStart(3, '0')}`
}

function historyRows(): Cell[][] {
  const header = ['time', 'patient_id', 'probability', 'band', ...FEATURES]
  const rows = checks.map((check) => {
    const p = probability(check.values)
    const time = new Date(check.at).toISOString()
    return [time, check.patient, Number(p.toFixed(4)), bandOf(p).name, ...check.values]
  })
  return [header, ...rows]
}

export function exportHistoryCsv() {
  downloadCsv('cella-history.csv', historyRows())
}

export function exportHistoryXlsx() {
  return downloadXlsx('cella-history.xlsx', historyRows())
}
