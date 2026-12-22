import { Activity, Clock, FileText, Info } from 'lucide-react'
import { Suspense } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { OverlayScrollbar } from './OverlayScrollbar'
import { ThemeToggle } from '@/components/ThemeToggle'

const NAV = [
  { to: '/', label: 'New check', icon: Activity },
  { to: '/history', label: 'History', icon: Clock },
  { to: '/how-it-works', label: 'How it works', icon: FileText },
  { to: '/about', label: 'About', icon: Info },
]

export function Layout() {
  return (
    <div className="min-h-dvh">
      {/* The same column as the page below it, with no box around it. */}
      <header className="mx-auto flex h-20 max-w-[912px] items-center justify-between px-4 md:h-24 md:px-6">
        <Link to="/" className="rounded-md">
          <Logo />
        </Link>
        <div className="flex items-center">
          <nav aria-label="Main" className="hidden gap-3 md:flex">
            {NAV.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-brand"
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <span className="mx-5 hidden h-5 w-px bg-border md:block" aria-hidden="true" />
          <ThemeToggle />
        </div>
      </header>

      <main className="pb-20 md:pb-0">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid h-20 grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className="group flex flex-col items-center gap-1.5 text-xs font-medium text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-brand"
          >
            <span className="h-[3px] w-5 rounded-full group-aria-[current=page]:bg-brand" />
            <Icon className="mt-1.5 size-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <OverlayScrollbar />
    </div>
  )
}
