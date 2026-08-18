
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground border-current", // Use border-current to inherit color, ensure text-foreground is applied
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

// Allow variant to accept 'success' and 'warning' or any string for flexibility
// if more variants are added to the cva function above.
export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
        variant?: "default" | "secondary" | "destructive" | "outline" | (string & {}); // Allow string for custom variants
    }


function Badge({ className, variant, ...props }: BadgeProps) {
  // Apply text-foreground explicitly for outline variant if needed, though border-current and text-foreground in cva should handle it.
  // The className prop allows overriding text color if specifically passed (like text-green-600).
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
