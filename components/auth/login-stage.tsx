"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

interface LoginStageProps {
  children: ReactNode;
  className: string;
}

export function LoginStage({
  children,
  className,
}: LoginStageProps): React.ReactElement {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let secondFrame: number | undefined;
    const firstFrame = window.requestAnimationFrame(() => {
      // Второй кадр гарантирует, что центральный герб успел попасть на экран.
      secondFrame = window.requestAnimationFrame(() => setIsReady(true));
    });

    return () => {
      window.cancelAnimationFrame(firstFrame);
      if (secondFrame !== undefined) {
        window.cancelAnimationFrame(secondFrame);
      }
    };
  }, []);

  return (
    <main
      className={className}
      data-motion={isReady ? "ready" : "pending"}
    >
      {children}
    </main>
  );
}
