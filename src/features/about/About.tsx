import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Disclaimer, ExternalLink, Facts, Page } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { KAGGLE_URL, SOURCE_URL } from '@/model/links'

const ROWS: [string, ReactNode][] = [
  ['Privacy', 'Everything runs in your browser. Nothing is uploaded. Use an anonymised ID, never a name.'],
  ['Medical use', 'None. cella is a learning prototype and has not been clinically validated.'],
  ['Built with', 'scikit-learn, React, TypeScript, Tailwind CSS, shadcn/ui'],
  [
    'Data',
    <>
      <ExternalLink href={KAGGLE_URL}>Breast Cancer Wisconsin (Diagnostic)</ExternalLink> by Wolberg, Street and
      Mangasarian, via UCI. CC BY 4.0.
    </>,
  ],
]

export default function About() {
  return (
    <Page
      title="About cella"
      subtitle="cella scores a breast biopsy from thirty cell measurements and shows what moved the score."
      actions={
        <Button asChild variant="outline">
          <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
            Source code
            <ArrowUpRight aria-hidden="true" />
          </a>
        </Button>
      }
    >
      <Facts rows={ROWS} />
      <Disclaimer />
    </Page>
  )
}
