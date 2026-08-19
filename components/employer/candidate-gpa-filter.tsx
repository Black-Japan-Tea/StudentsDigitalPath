"use client";

import { useState } from "react";
import { ru } from "@/locales/ru";

const MIN_GPA = 0.1;
const MAX_GPA = 5;
const GPA_STEP = 0.1;

interface CandidateGpaFilterProps {
  initialValue?: number;
}

function normalizeGpa(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return MIN_GPA;
  const clamped = Math.min(MAX_GPA, Math.max(MIN_GPA, value));
  return Math.round(clamped / GPA_STEP) * GPA_STEP;
}

export function CandidateGpaFilter({
  initialValue,
}: CandidateGpaFilterProps): React.ReactElement {
  const [value, setValue] = useState<number>(() => normalizeGpa(initialValue));
  const formattedValue = value.toFixed(1);

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium" htmlFor="minGpa">
        {ru.employer.gpaFrom}
      </label>
      <input
        aria-describedby="minGpa-value"
        aria-valuetext={formattedValue}
        className="m-0 block h-6 w-full cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        id="minGpa"
        max={MAX_GPA}
        min={MIN_GPA}
        name="minGpa"
        onChange={(event) => setValue(Number(event.currentTarget.value))}
        step={GPA_STEP}
        type="range"
        value={value}
      />
      <p
        aria-live="polite"
        className="text-xs text-muted-foreground"
        id="minGpa-value"
      >
        {ru.employer.currentValue}: {formattedValue}
      </p>
    </div>
  );
}
