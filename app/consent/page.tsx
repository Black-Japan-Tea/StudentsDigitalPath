import { ShieldCheck } from "lucide-react";
import { acceptConsentsAction } from "@/app/consent/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";
export default async function ConsentPage(): Promise<React.ReactElement> {
  await requireUser();
  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary/40 px-6">
      <div className="w-full max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-primary" />
              {ru.auth.consentTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {ru.auth.consentDescription}
            </p>
            <form action={acceptConsentsAction}>
              <Button className="w-full" size="lg" type="submit">
                {ru.auth.consentAccept}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
