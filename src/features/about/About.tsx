import type { ReactNode } from 'react'
import { ModelDownload } from './ModelDownload'
import { Disclaimer, Page } from '@/components/shared'
import { Button } from '@/components/ui/button'
import stats from '@/model/stats.json'

const KAGGLE_URL = 'https://www.kaggle.com/datasets/uciml/breast-cancer-wisconsin-data'

const correct = stats.tp + stats.tn
const total = correct + stats.fp + stats.fn
const accuracy = ((correct / total) * 100).toFixed(1)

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
      <dl className="divide-y border-y">
        <Fact term="Accuracy">
          {accuracy}% of {total} test cases
        </Fact>
        <Fact term="Privacy">Everything stays in your browser.</Fact>
        <Fact term="Data">
          <a href={KAGGLE_URL} target="_blank" rel="noopener noreferrer" className="link">
            Breast Cancer Wisconsin
          </a>{' '}
          by Wolberg, Street and Mangasarian, CC BY 4.0
        </Fact>
      </dl>
      <Disclaimer />
    </Page>
  )
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_1fr] gap-3 py-3.5 text-sm sm:grid-cols-[13rem_1fr]">
      <dt className="text-muted-foreground">{term}</dt>
      <dd>{children}</dd>
    </div>
  )
}
