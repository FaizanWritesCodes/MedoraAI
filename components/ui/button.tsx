import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-xl text-sm font-semibold transition-all duration-150 outline-none select-none disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow",
        outline:
          "border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 shadow-sm",
        secondary:
          "bg-slate-100 hover:bg-slate-200 text-slate-800",
        ghost:
          "hover:bg-slate-100 text-slate-700 hover:text-slate-900",
        destructive:
          "bg-rose-600 hover:bg-rose-700 text-white shadow-sm",
        link:
          "text-blue-600 underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 py-2.5 gap-2",
        sm: "h-9 px-3.5 py-1.5 text-xs rounded-lg gap-1.5",
        lg: "h-12 px-7 py-3 text-base rounded-xl gap-2.5",
        icon: "w-10 h-10 rounded-xl p-0",
        "icon-sm": "w-8 h-8 rounded-lg p-0",
        "icon-lg": "w-12 h-12 rounded-xl p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
