import { cn } from "@/lib/utils";

export function MatchRing({
  score,
  size = "default",
}: {
  score: number;
  size?: "default" | "large";
}): React.ReactElement {
  const color =
    score >= 80
      ? "text-success"
      : score >= 60
        ? "text-primary"
        : "text-warning-foreground";
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full bg-secondary",
        size === "large" ? "h-28 w-28" : "h-16 w-16",
      )}
    >
      <svg
        className="absolute inset-0 h-full w-full -rotate-90"
        viewBox="0 0 36 36"
        aria-hidden="true"
      >
        <path
          className="stroke-border"
          fill="none"
          strokeWidth="3"
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        />
        <path
          className="stroke-current text-primary"
          fill="none"
          strokeLinecap="round"
          strokeWidth="3"
          strokeDasharray={`${score}, 100`}
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        />
      </svg>
      <span
        className={cn(
          "relative font-bold",
          color,
          size === "large" ? "text-3xl" : "text-lg",
        )}
      >
        {score}%
      </span>
    </div>
  );
}
