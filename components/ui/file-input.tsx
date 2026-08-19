"use client";

import { useId, useState } from "react";
import { FileUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { ru } from "@/locales/ru";

interface FileInputProps {
  accept?: string;
  ariaLabel: string;
  className?: string;
  multiple?: boolean;
  name: string;
  required?: boolean;
}

export function FileInput({
  accept,
  ariaLabel,
  className,
  multiple = false,
  name,
  required = false,
}: FileInputProps): React.ReactElement {
  const id = useId();
  const [names, setNames] = useState<string[]>([]);
  return (
    <div className={cn("space-y-2", className)}>
      <input
        accept={accept}
        aria-label={ariaLabel}
        className="sr-only"
        id={id}
        multiple={multiple}
        name={name}
        onChange={(event) =>
          setNames(Array.from(event.target.files ?? []).map((file) => file.name))
        }
        required={required}
        type="file"
      />
      <label
        className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-semibold transition-colors hover:bg-muted focus-within:ring-2 focus-within:ring-ring"
        htmlFor={id}
      >
        <FileUp className="h-4 w-4 text-primary" />
        {ru.integration.chooseFiles}
      </label>
      <p className="truncate text-xs text-muted-foreground">
        {names.length > 0
          ? names.join(", ")
          : ru.integration.noFilesSelected}
      </p>
    </div>
  );
}
