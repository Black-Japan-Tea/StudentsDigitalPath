"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ru } from "@/locales/ru";

interface CalendarDay {
  value: string;
  day: number;
}

export interface DatePickerProps {
  ariaLabel: string;
  className?: string;
  defaultValue?: string;
  id?: string;
  name: string;
  required?: boolean;
}

const MONTH_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const DISPLAY_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

const DAY_LABEL_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function parseDateValue(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return undefined;
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function dateValue(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function monthStart(value: string): Date {
  const selected = parseDateValue(value);
  const source = selected ?? new Date();
  return new Date(
    Date.UTC(
      selected ? source.getUTCFullYear() : source.getFullYear(),
      selected ? source.getUTCMonth() : source.getMonth(),
      1,
    ),
  );
}

function calendarDays(month: Date): CalendarDay[] {
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const firstWeekday = (month.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  return Array.from({ length: firstWeekday + daysInMonth }, (_, index) => {
    const day = index - firstWeekday + 1;
    if (day < 1) return { value: "", day: 0 };
    const date = new Date(Date.UTC(year, monthIndex, day));
    return { value: dateValue(date), day };
  });
}

export function DatePicker({
  ariaLabel,
  className,
  defaultValue = "",
  id,
  name,
  required = false,
}: DatePickerProps): React.ReactElement {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const generatedId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [value, setValue] = React.useState(defaultValue);
  const [visibleMonth, setVisibleMonth] = React.useState(() =>
    monthStart(defaultValue),
  );

  React.useEffect(() => {
    function dismiss(event: PointerEvent): void {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const selectedDate = parseDateValue(value);
  const displayValue = selectedDate
    ? DISPLAY_FORMATTER.format(selectedDate)
    : ru.calendar.placeholder;

  function changeMonth(offset: number): void {
    setVisibleMonth(
      (current) =>
        new Date(
          Date.UTC(
            current.getUTCFullYear(),
            current.getUTCMonth() + offset,
            1,
          ),
        ),
    );
  }

  function chooseDate(nextValue: string): void {
    setValue(nextValue);
    setOpen(false);
  }

  return (
    <div className={cn("relative", className)} ref={rootRef}>
      <input name={name} readOnly type="hidden" value={value} />
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={ariaLabel}
        className="flex h-11 w-full items-center justify-between rounded-lg border border-input bg-background px-3 text-left text-sm transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        id={id ?? generatedId}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className={selectedDate ? "text-foreground" : "text-muted-foreground"}>
          {displayValue}
        </span>
        <CalendarDays className="h-4 w-4 text-muted-foreground" />
      </button>
      {required && value === "" ? (
        <span className="sr-only">{ru.calendar.required}</span>
      ) : null}
      {open ? (
        <div
          aria-label={ru.calendar.dialogLabel}
          className="absolute left-0 top-12 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-4 shadow-card animate-in fade-in-0 zoom-in-95"
          role="dialog"
        >
          <div className="flex items-center justify-between gap-3">
            <button
              aria-label={ru.calendar.previousMonth}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => changeMonth(-1)}
              type="button"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="font-semibold capitalize">
              {MONTH_FORMATTER.format(visibleMonth)}
            </p>
            <button
              aria-label={ru.calendar.nextMonth}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => changeMonth(1)}
              type="button"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-7 text-center text-xs font-medium text-muted-foreground">
            {ru.calendar.weekdays.map((weekday) => (
              <span className="py-2" key={weekday}>
                {weekday}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays(visibleMonth).map((item, index) =>
              item.value ? (
                <button
                  aria-label={DAY_LABEL_FORMATTER.format(
                    parseDateValue(item.value) ?? visibleMonth,
                  )}
                  aria-pressed={item.value === value}
                  data-date-value={item.value}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg text-sm hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    item.value === value &&
                      "bg-primary text-primary-foreground hover:bg-primary",
                  )}
                  key={item.value}
                  onClick={() => chooseDate(item.value)}
                  type="button"
                >
                  {item.day}
                </button>
              ) : (
                <span aria-hidden="true" className="h-9 w-9" key={`empty-${index}`} />
              ),
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
