import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:pointer-events-none disabled:opacity-50 shadow-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
