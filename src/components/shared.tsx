import { cn } from 'cn'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import type { Band } from '@/model/bands'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

/** Mobile top bar, the page header and the column every page shares. */
export function Page(props: {
  title: ReactNode
  subtitle: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <header className="flex h-16 items-center justify-between gap-3 border-b bg-card px-4 md:hidden">
        <Link to="/" className="rounded-md">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>
      <div className="mx-auto flex max-w-[912px] flex-col gap-10 px-4 pt-8 pb-8 md:px-6 md:pt-14 md:pb-16">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="display">{props.title}</h1>
            <p className="copy text-muted-foreground">{props.subtitle}</p>
          </div>
          {props.actions && <div className="flex shrink-0 gap-2">{props.actions}</div>}
        </div>
        {props.children}
      </div>
    </>
  )
}

/** One titled part of a page, under a hairline rule. */
export function Section(props: { id?: string; title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <section id={props.id} className="flex scroll-mt-6 flex-col gap-5 border-t pt-8">
      <div>
        <h2 className="title">{props.title}</h2>
        {props.intro && <p className="copy mt-2 text-muted-foreground">{props.intro}</p>}
      </div>
      {props.children}
    </section>
  )
}

/** Plain facts as label and value rows. */
export function Facts({ rows }: { rows: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="divide-y border-y">
      {rows.map(([term, meaning]) => (
        <div key={term} className="grid grid-cols-[7.5rem_1fr] gap-3 py-3.5 text-sm sm:grid-cols-[13rem_1fr]">
          <dt className="text-muted-foreground">{term}</dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Pill({ band, children, dotClassName }: { band: Band; children?: ReactNode; dotClassName?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'gap-1.5 py-1 pr-3 pl-2.5 font-semibold',
        band.key === 'high' ? 'border-malignant-solid bg-malignant-solid text-white' : band.text,
      )}
    >
      <span className={cn('size-1.5 rounded-full bg-current', dotClassName)} />
      {children ?? band.name}
    </Badge>
  )
}

export function Disclaimer() {
  return (
    <p className="text-sm text-muted-foreground">
      Research prototype, not a diagnostic device. A clinician must review every result.
    </p>
  )
}

export function ExternalLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('link break-words', className)}
    >
      {children}
    </a>
  )
}
