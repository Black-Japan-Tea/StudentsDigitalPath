"use client";

import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useMutationResult } from "@/components/forms/mutation-form";
import { ru } from "@/locales/ru";

interface FormActionButtonProps extends ButtonProps {
  feedback?: "saved" | "sent" | "completed" | "done";
  pendingLabel?: string;
}

export function FormActionButton({
  children,
  disabled,
  feedback,
  pendingLabel = ru.common.loading,
  ...props
}: FormActionButtonProps): React.ReactElement {
  const { pending } = useFormStatus();
  const result = useMutationResult();
  const wasPending = useRef(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (pending) {
      wasPending.current = true;
      setSaved(false);
      return;
    }
    if (result) return;
    if (!wasPending.current || feedback === undefined) return;
    wasPending.current = false;
    setSaved(true);
    const timeoutId = window.setTimeout(() => setSaved(false), 1_800);
    return () => window.clearTimeout(timeoutId);
  }, [feedback, pending, result]);

  useEffect(() => {
    if (!result || result.sequence === 0 || result.status !== "success") return;
    setSaved(true);
    const timeoutId = window.setTimeout(() => setSaved(false), 1_800);
    return () => window.clearTimeout(timeoutId);
  }, [result]);

  const feedbackLabel =
    feedback === "sent"
      ? ru.common.sent
      : feedback === "completed"
        ? ru.common.completed
        : feedback === "done"
          ? ru.common.done
          : ru.common.saved;

  return (
    <Button disabled={disabled || pending} mutationFeedback={false} {...props}>
      {pending ? (
        <>
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          {pendingLabel}
        </>
      ) : saved ? (
        <>
          <Check className="h-4 w-4" aria-hidden="true" />
          {feedbackLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
