import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import { FEATURES } from '@/model/model'

/** The form on the Predict page, kept while you visit other pages. */
export type Draft = {
  patient: string
  values: string[]
  /** The inputs that produced the result on screen, or null when there is none. */
  result: { values: number[]; label: string } | null
}

export const emptyDraft: Draft = { patient: '', values: FEATURES.map(() => ''), result: null }

export const DraftContext = createContext<[Draft, Dispatch<SetStateAction<Draft>>] | null>(null)

export const useDraft = () => useContext(DraftContext)!

export function parseValue(text: string) {
  const value = Number(text.trim().replace(',', '.'))
  return text.trim() && Number.isFinite(value) && value >= 0 ? value : null
}

export const filledDraft = (patient: string, values: number[], label: string): Draft => ({
  patient,
  values: values.map(String),
  result: { values, label },
})
