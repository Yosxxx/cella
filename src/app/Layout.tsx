import { Activity, Clock, FileText, Info } from 'lucide-react'
import { Suspense } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { OverlayScrollbar } from './OverlayScrollbar'
import { ThemeToggle } from '@/components/ThemeToggle'

const NAV = [
  { to: '/', label: 'Predict', short: 'Predict', icon: Activity },
  { to: '/history', label: 'History', short: 'History', icon: Clock },
  { to: '/how-it-works', label: 'How it works', short: 'Docs', icon: FileText },
  { to: '/about', label: 'About', short: 'About', icon: Info },
]

export function Layout() {
  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-card px-4 pt-6 pb-4 md:flex">
        <div className="flex flex-col gap-7">
          <div className="flex items-center justify-between gap-2 pl-2">
            <Link to="/" className="rounded-md">
              <Logo />
            </Link>
            <ThemeToggle />
          </div>
          <nav aria-label="Main" className="flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end
                className="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground [&[aria-current=page]>svg]:text-brand"
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-20 md:pb-0">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid h-20 grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV.map(({ to, short, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className="group flex flex-col items-center gap-1.5 text-[11px] font-medium text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-brand"
          >
            <span className="h-[3px] w-5 rounded-full group-aria-[current=page]:bg-brand" />
            <Icon className="mt-1.5 size-5" aria-hidden="true" />
            {short}
          </NavLink>
        ))}
      </nav>

      <OverlayScrollbar />
    </div>
  )
}
