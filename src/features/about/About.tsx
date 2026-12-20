import { ArrowUpRight } from 'lucide-react'
import { Disclaimer, ExternalLink, Page } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KAGGLE_URL, SOURCE_URL } from '@/model/links'
import stats from '@/model/stats.json'

const tested = stats.tp + stats.tn + stats.fp + stats.fn
const accuracy = (stats.tp + stats.tn) / tested

const STACK = [
  ['Model', ['scikit-learn', 'StandardScaler', 'LogisticRegression']],
  ['Data work', ['Python', 'pandas', 'NumPy', 'Jupyter']],
  ['App', ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'KaTeX']],
] as const

export default function About() {
  return (
    <Page
      title="About cella"
      subtitle="A small, open tool that shows how a classic machine-learning model reads a breast biopsy, and is honest about what it can’t do."
      actions={
        <Button asChild variant="outline">
          <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
            Source code
            <ArrowUpRight aria-hidden="true" />
          </a>
        </Button>
      }
    >
      <section className="max-w-2xl">
        <h2 className="title">What it is</h2>
        <p className="mt-3 text-[15px] leading-7">
          You enter the thirty measurements that image-analysis software takes from a fine-needle aspirate, or try a
          real case from the dataset. cella returns the probability that the lump is malignant, places it on a
          four-band scale and shows which measurements moved it.
        </p>
        <p className="mt-3 text-[15px] leading-7 text-muted-foreground">
          It learned from 398 of the dataset’s 569 real cases and was right on {(accuracy * 100).toFixed(1)}% of the
          other {tested}, which it never saw. It began as a notebook comparing six
          classifiers and a basic Streamlit form; cella rebuilds it to explain its answer and to work on a phone.
        </p>
      </section>

      <section className="grid gap-8 border-t pt-8 md:grid-cols-2 md:gap-10">
        <div>
          <h2 className="title">Your data stays with you</h2>
          <p className="mt-3 text-[15px] leading-7 text-muted-foreground">
            The model runs in your browser. Measurements and history stay on this device, imported files are read
            here, and nothing is uploaded. Still, use an anonymised ID, never a patient’s name.
          </p>
        </div>
        <div>
          <h2 className="title">Not a medical device</h2>
          <p className="mt-3 text-[15px] leading-7 text-muted-foreground">
            cella is a research and learning prototype. It has not been clinically validated or approved. Never use it
            to make or delay a medical decision; a qualified clinician must review every result.
          </p>
        </div>
      </section>

      <section>
        <h2 className="title">Built with</h2>
        <dl className="mt-4 divide-y border-y">
          {STACK.map(([group, tools]) => (
            <div key={group} className="grid gap-3 py-4 sm:grid-cols-[9rem_1fr]">
              <dt className="pt-1 text-xs font-semibold text-muted-foreground">{group}</dt>
              <dd className="flex flex-wrap gap-2">
                {tools.map((tool) => (
                  <Badge key={tool} variant="outline" className="px-3 py-1 text-[13px]">
                    {tool}
                  </Badge>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="title">Credits</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6">
          The dataset was created by Dr. William H. Wolberg, W. Nick Street and Olvi L. Mangasarian at the University
          of Wisconsin–Madison, and is shared by the UCI Machine Learning Repository under CC BY 4.0. It is also on{' '}
          <ExternalLink href={KAGGLE_URL}>Kaggle</ExternalLink>. The logo’s single notch stands for concavity, one of
          the strongest signals the model uses.
        </p>
      </section>
      <Disclaimer />
    </Page>
  )
}
