import { CircleHelp } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ru } from "@/locales/ru";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  description: string;
  label: string;
  className?: string;
  variant?: BadgeProps["variant"];
}

export function StatusBadge({
  description,
  label,
  className,
  variant = "default",
}: StatusBadgeProps): React.ReactElement {
  return (
    <Badge className={cn("gap-1.5", className)} variant={variant}>
      <span>{label}</span>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            aria-label={`${ru.common.statusHelp}: ${label}`}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
            type="button"
          >
            <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent>{description}</TooltipContent>
      </Tooltip>
    </Badge>
  );
}
