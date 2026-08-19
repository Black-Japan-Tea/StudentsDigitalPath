import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ru } from "@/locales/ru";

export type SortDirection = "asc" | "desc";

interface SortableTableHeaderProps {
  label: string;
  sortKey: string;
  activeSort: string;
  activeDirection: SortDirection;
  query: Readonly<Record<string, string | undefined>>;
  className?: string;
}

export function SortableTableHeader({
  label,
  sortKey,
  activeSort,
  activeDirection,
  query,
  className,
}: SortableTableHeaderProps): React.ReactElement {
  const isActive = activeSort === sortKey;
  const nextDirection: SortDirection =
    isActive && activeDirection === "asc" ? "desc" : "asc";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value);
  }
  params.set("sort", sortKey);
  params.set("direction", nextDirection);
  const displayedDirection: SortDirection = isActive
    ? activeDirection
    : "asc";
  const directionLabel = nextDirection === "asc" ? ru.common.ascending : ru.common.descending;

  return (
    <th className={cn("px-3 py-3", className)} scope="col">
      <Link
        className="inline-flex min-h-11 items-center gap-2 rounded-md font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        href={`?${params.toString()}`}
        aria-label={`${ru.common.sortBy}: ${label}, ${directionLabel}`}
      >
        <span>{label}</span>
        <ArrowDown
          className={cn(
            "h-4 w-4 transition-transform",
            displayedDirection === "asc" && "rotate-180",
            !isActive && "opacity-60",
          )}
          aria-hidden="true"
        />
      </Link>
    </th>
  );
}
