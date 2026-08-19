"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const EMPTY_VALUE = "__select_empty_value__";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps {
  ariaLabel?: string;
  className?: string;
  defaultValue?: string;
  disabled?: boolean;
  id?: string;
  name: string;
  onValueChange?: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  required?: boolean;
  value?: string;
}

export function SelectField({
  ariaLabel,
  className,
  defaultValue = "",
  disabled = false,
  id,
  name,
  onValueChange,
  options,
  placeholder,
  required = false,
  value,
}: SelectFieldProps): React.ReactElement {
  const generatedId = React.useId();
  const triggerId = id ?? generatedId;
  const [internalValue, setInternalValue] = React.useState(
    value ?? defaultValue,
  );

  React.useEffect(() => {
    if (value !== undefined) setInternalValue(value);
  }, [value]);

  const uiValue = internalValue === "" ? EMPTY_VALUE : internalValue;

  function changeValue(nextValue: string): void {
    const normalized = nextValue === EMPTY_VALUE ? "" : nextValue;
    setInternalValue(normalized);
    onValueChange?.(normalized);
  }

  return (
    <>
      <input name={name} readOnly type="hidden" value={internalValue} />
      <SelectPrimitive.Root
        disabled={disabled}
        onValueChange={changeValue}
        required={required}
        value={uiValue}
      >
        <SelectPrimitive.Trigger
          aria-label={ariaLabel}
          className={cn(
            "group flex h-11 w-full min-w-0 items-center rounded-lg border border-input bg-background pl-3 pr-4 text-sm transition-colors hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          id={triggerId}
        >
          <SelectPrimitive.Value
            className="min-w-0 flex-1 truncate text-left"
            placeholder={placeholder}
          />
          <SelectPrimitive.Icon asChild>
            <ChevronDown
              aria-hidden="true"
              className="ml-auto h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
              data-select-chevron
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            className="z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-card data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
            position="popper"
            sideOffset={6}
          >
            <SelectPrimitive.ScrollUpButton className="flex h-8 items-center justify-center">
              <ChevronDown className="h-4 w-4 rotate-180" />
            </SelectPrimitive.ScrollUpButton>
            <SelectPrimitive.Viewport className="p-1">
              {options.map((option) => (
                <SelectPrimitive.Item
                  className="relative flex min-h-10 cursor-default select-none items-center rounded-lg py-2 pl-9 pr-3 text-sm outline-none data-[disabled]:pointer-events-none data-[highlighted]:bg-primary/10 data-[highlighted]:text-primary data-[disabled]:opacity-50"
                  disabled={option.disabled}
                  data-option-value={option.value}
                  key={`${option.value}-${option.label}`}
                  value={option.value === "" ? EMPTY_VALUE : option.value}
                >
                  <span className="absolute left-3 flex h-4 w-4 items-center justify-center">
                    <SelectPrimitive.ItemIndicator>
                      <Check className="h-4 w-4 text-primary" />
                    </SelectPrimitive.ItemIndicator>
                  </span>
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
            <SelectPrimitive.ScrollDownButton className="flex h-8 items-center justify-center">
              <ChevronDown className="h-4 w-4" />
            </SelectPrimitive.ScrollDownButton>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </>
  );
}
