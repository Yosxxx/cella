import * as React from "react"
import { cn } from "cn"

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-full border border-input bg-transparent px-4 text-base shadow-xs transition-colors selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground max-md:h-11 md:text-sm dark:bg-input/30",
        className
      )}
      {...props}
    />
  )
}

export { Input }
