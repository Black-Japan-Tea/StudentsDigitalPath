import Link from "next/link";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ru } from "@/locales/ru";

export default function ForbiddenPage(): React.ReactElement {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="max-w-md text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldX className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-3xl font-bold">{ru.auth.forbiddenTitle}</h1>
        <p className="mt-3 text-muted-foreground">
          {ru.auth.forbiddenDescription}
        </p>
        <Button asChild className="mt-6">
          <Link href="/">{ru.common.back}</Link>
        </Button>
      </div>
    </main>
  );
}
