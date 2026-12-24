import { useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark'

// index.html reads the same key before the first paint.
const KEY = 'cella:theme'
const listeners = new Set<() => void>()

/** Dark unless the visitor has chosen light. */
function preferred(): Theme {
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

let theme = preferred()

function apply(next: Theme) {
  theme = next
  document.documentElement.classList.toggle('dark', next === 'dark')
  listeners.forEach((listener) => listener())
}

apply(theme)
window.addEventListener('storage', (event) => {
  if (event.key === KEY || event.key === null) apply(preferred())
})

export function toggleTheme() {
  const next = theme === 'dark' ? 'light' : 'dark'
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // Storage is blocked: the choice lasts for this visit only.
  }
  apply(next)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useTheme = () => useSyncExternalStore(subscribe, () => theme)
