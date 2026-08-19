"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { useMutationResult } from "@/components/forms/mutation-form";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border border-border bg-background hover:bg-muted",
        ghost: "hover:bg-muted hover:text-foreground",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      size: {
        default: "h-11",
        sm: "h-9 min-h-9 px-3",
        lg: "h-12 px-6 text-base",
        icon: "h-11 w-11 px-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  mutationFeedback?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, children, disabled, mutationFeedback = true, type, ...props }, ref) => {
    const Component = asChild ? Slot : "button";
    const { pending } = useFormStatus();
    const result = useMutationResult();
    const [confirmed, setConfirmed] = React.useState(false);
    const isMutationSubmit =
      mutationFeedback && !asChild && type === "submit" && result !== null;

    React.useEffect(() => {
      if (!isMutationSubmit || result.status !== "success" || result.sequence === 0)
        return;
      setConfirmed(true);
      const timeoutId = window.setTimeout(() => setConfirmed(false), 1_800);
      return () => window.clearTimeout(timeoutId);
    }, [isMutationSubmit, result?.sequence, result?.status]);

    return (
      <Component
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || (isMutationSubmit && pending)}
        ref={ref}
        type={type}
        {...props}
      >
        {confirmed && size !== "icon" ? (
          <>
            <Check className="h-4 w-4" aria-hidden="true" />
            {result?.completionLabel}
          </>
        ) : (
          children
        )}
      </Component>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
