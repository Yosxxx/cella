import type { ReactNode } from 'react'
import { ModelDownload } from './ModelDownload'
import { Disclaimer, ExternalLink, Facts, Page } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { KAGGLE_URL } from '@/model/links'
import stats from '@/model/stats.json'

const { tp, fp, fn, tn } = stats
const total = tp + fp + fn + tn

const ROWS: [string, ReactNode][] = [
  ['Accuracy', `${(((tp + tn) / total) * 100).toFixed(1)}% of ${total} test cases`],
  ['Privacy', 'Everything stays in your browser.'],
  [
    'Data',
    <>
      <ExternalLink href={KAGGLE_URL}>Breast Cancer Wisconsin</ExternalLink> by Wolberg, Street and Mangasarian, CC BY 4.0
    </>,
  ],
]

export default function About() {
  return (
    <Page
      title="About"
      subtitle="cella scores a breast biopsy from thirty cell measurements."
      actions={
        <>
          <ModelDownload />
          <Button variant="outline" disabled>
            Source code (soon)
          </Button>
        </>
      }
    >
      <Facts rows={ROWS} />
      <Disclaimer />
    </Page>
  )
}
