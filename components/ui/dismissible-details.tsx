"use client";

import * as React from "react";

export const DismissibleDetails = React.forwardRef<
  HTMLDetailsElement,
  React.DetailsHTMLAttributes<HTMLDetailsElement>
>(function DismissibleDetails(props, forwardedRef): React.ReactElement {
  const localRef = React.useRef<HTMLDetailsElement>(null);

  React.useImperativeHandle(forwardedRef, () => localRef.current!, []);

  React.useEffect(() => {
    function dismiss(event: PointerEvent): void {
      const details = localRef.current;
      if (details?.open && !details.contains(event.target as Node)) {
        details.open = false;
      }
    }
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape" && localRef.current?.open) {
        localRef.current.open = false;
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return <details ref={localRef} {...props} />;
});
