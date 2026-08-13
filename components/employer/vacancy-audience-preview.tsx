"use client";

import { useState } from "react";
import { Eye, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { VacancyAudienceInput } from "@/lib/validation/vacancy";
import { ru } from "@/locales/ru";

interface AudienceResponse {
  count?: number;
  error?: string;
}

export function VacancyAudiencePreview({
  getInput,
}: {
  getInput: () => VacancyAudienceInput | null;
}): React.ReactElement {
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function calculate(): Promise<void> {
    const input = getInput();
    if (!input) {
      setError(ru.vacancies.audienceValidationError);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/employer/vacancies/audience", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const payload: unknown = await response.json();
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new Error(ru.vacancies.invalidAudienceResponse);
      }
      const result = payload as AudienceResponse;
      if (!response.ok || typeof result.count !== "number") {
        throw new Error(result.error ?? ru.vacancies.audienceError);
      }
      setCount(result.count);
    } catch (caught: unknown) {
      setError(
        caught instanceof Error ? caught.message : ru.vacancies.audienceError,
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="rounded-xl bg-primary/5 p-5 text-center">
        <Eye className="mx-auto h-7 w-7 text-primary" />
        <p className="mt-3 text-3xl font-bold text-primary">
          {count === null ? "—" : count}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {ru.vacancies.audienceResult}
        </p>
      </div>
      <Button
        className="mt-4 w-full"
        type="button"
        variant="outline"
        onClick={calculate}
        disabled={loading}
      >
        {loading ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <RefreshCw className="h-4 w-4" />
        )}
        {ru.vacancies.calculateAudience}
      </Button>
      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
