"use client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/components/ui/toast";

export function UiProvider({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactElement {
  return (
    <TooltipProvider delayDuration={250}>
      <ToastProvider>{children}</ToastProvider>
    </TooltipProvider>
  );
}
