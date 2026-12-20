import { cn } from 'cn'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { useLayoutEffect, useRef } from 'react'

/** A display equation written in LaTeX. */
export function Formula({ tex, className }: { tex: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    katex.render(tex, ref.current!, { displayMode: true, throwOnError: false })
  }, [tex])
  return <div ref={ref} className={cn('overflow-x-auto overflow-y-hidden py-1 [&_.katex-display]:my-2', className)} />
}
