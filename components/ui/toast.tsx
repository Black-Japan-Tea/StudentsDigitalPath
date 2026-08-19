"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastKind = "success" | "error";

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

export interface ToastApi {
  notify: (kind: ToastKind, message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactElement {
  const nextId = useRef(1);
  const [items, setItems] = useState<ToastItem[]>([]);
  const notify = useCallback((kind: ToastKind, message: string): void => {
    const id = nextId.current;
    nextId.current += 1;
    setItems((current) => [...current, { id, kind, message }]);
    window.setTimeout(
      () => setItems((current) => current.filter((item) => item.id !== id)),
      4_000,
    );
  }, []);
  const api = useMemo<ToastApi>(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-6 right-6 z-[100] flex w-[min(24rem,calc(100vw-3rem))] flex-col gap-3"
      >
        {items.map((item) => {
          const Icon = item.kind === "success" ? CheckCircle2 : XCircle;
          return (
            <div
              className={cn(
                "flex items-start gap-3 rounded-xl border bg-card px-4 py-3 text-sm shadow-card animate-in slide-in-from-right-4",
                item.kind === "success"
                  ? "border-success/30 text-success"
                  : "border-destructive/30 text-destructive",
              )}
              key={item.id}
              role={item.kind === "error" ? "alert" : "status"}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="font-medium text-foreground">{item.message}</p>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error("ToastProvider не подключён");
  return context;
}
