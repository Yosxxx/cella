import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import { FEATURES } from '@/model/model'

/** The form on the New check page, kept while you visit other pages. */
export type Draft = {
  patient: string
  values: string[]
  /** The inputs that produced the result on screen, or null when there is none. */
  result: { values: number[]; label: string } | null
}

export const emptyDraft: Draft = {
  patient: '',
  values: FEATURES.map(() => ''),
  result: null,
}

export function filledDraft(patient: string, values: number[], label: string): Draft {
  return {
    patient,
    values: values.map(String),
    result: { values, label },
  }
}

export const DraftContext = createContext<[Draft, Dispatch<SetStateAction<Draft>>] | null>(null)

export function useDraft() {
  const draft = useContext(DraftContext)
  if (!draft) throw new Error('useDraft needs a DraftContext around it.')
  return draft
}
