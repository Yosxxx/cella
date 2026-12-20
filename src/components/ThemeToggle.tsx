import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toggleTheme, useTheme } from '@/lib/theme'

export function ThemeToggle() {
  const dark = useTheme() === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  const Icon = dark ? Sun : Moon
  return (
    <Button variant="outline" size="icon" onClick={toggleTheme} aria-label={label} title={label}>
      <Icon aria-hidden="true" />
    </Button>
  )
}
