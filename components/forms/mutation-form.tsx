"use client";

import {
  createContext,
  useActionState,
  useContext,
  useEffect,
} from "react";
import { useToast } from "@/components/ui/toast";
import { ru } from "@/locales/ru";

type MutationStatus = "idle" | "success" | "error";

interface MutationState {
  sequence: number;
  status: MutationStatus;
}

export interface MutationResult {
  completionLabel: string;
  sequence: number;
  status: MutationStatus;
}

const initialState: MutationState = { sequence: 0, status: "idle" };
const MutationResultContext = createContext<MutationResult | null>(null);

interface MutationFormProps
  extends Omit<React.ComponentPropsWithoutRef<"form">, "action"> {
  action: (formData: FormData) => Promise<void>;
  failureMessage?: string;
  completionLabel?: string;
  successMessage?: string;
}

function isRedirectError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("digest" in error)) return false;
  const digest = error.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

export function MutationForm({
  action,
  children,
  completionLabel = ru.common.done,
  failureMessage = ru.common.actionFailed,
  successMessage = ru.common.actionSucceeded,
  ...props
}: MutationFormProps): React.ReactElement {
  const { notify } = useToast();
  const [state, formAction] = useActionState(
    async (previous: MutationState, formData: FormData): Promise<MutationState> => {
      try {
        await action(formData);
        return { sequence: previous.sequence + 1, status: "success" };
      } catch (error: unknown) {
        if (isRedirectError(error)) throw error;
        console.error(failureMessage, error);
        return { sequence: previous.sequence + 1, status: "error" };
      }
    },
    initialState,
  );

  useEffect(() => {
    if (state.sequence === 0) return;
    notify(
      state.status === "success" ? "success" : "error",
      state.status === "success" ? successMessage : failureMessage,
    );
  }, [
    failureMessage,
    notify,
    state.sequence,
    state.status,
    successMessage,
  ]);

  return (
    <MutationResultContext.Provider value={{ ...state, completionLabel }}>
      <form action={formAction} {...props}>
        {children}
      </form>
    </MutationResultContext.Provider>
  );
}

export function useMutationResult(): MutationResult | null {
  return useContext(MutationResultContext);
}
