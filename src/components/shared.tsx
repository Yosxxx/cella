import { cn } from 'cn'
import type { ReactNode } from 'react'
import type { Band } from '@/model/bands'

type PageProps = {
  title: string
  subtitle: string
  /** Buttons beside the title. */
  actions?: ReactNode
  children: ReactNode
}

/** The page header and the column every page shares. */
export function Page({ title, subtitle, actions, children }: PageProps) {
  return (
    <div className="mx-auto flex max-w-[912px] flex-col gap-10 px-4 pt-4 pb-8 md:px-6 md:pt-8 md:pb-16">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="display">{title}</h1>
          <p className="copy text-muted-foreground">{subtitle}</p>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  )
}

/** The name of a result band in its colour. */
export function BandBadge({ band, dotClassName }: { band: Band; dotClassName?: string }) {
  const colours = band.key === 'high' ? 'border-malignant-solid bg-malignant-solid text-white' : band.text

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border py-1 pr-3 pl-2.5 text-xs font-semibold whitespace-nowrap',
        colours,
      )}
    >
      <span className={cn('size-1.5 rounded-full bg-current', dotClassName)} />
      {band.name}
    </span>
  )
}

export function Disclaimer() {
  return (
    <p className="text-sm text-muted-foreground">
      Research prototype, not a diagnostic device. A clinician must review every result.
    </p>
  )
}
