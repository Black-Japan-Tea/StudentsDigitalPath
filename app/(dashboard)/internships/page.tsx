import Link from "next/link";
import { AlertTriangle, ArrowRight, BriefcaseBusiness } from "lucide-react";
import { StatusStepper } from "@/components/internships/status-stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { listInternships } from "@/lib/repositories/internship-query-repository";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { ru } from "@/locales/ru";
export default async function InternshipsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const internships = await listInternships(user);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.internship.title}</h1>
        <p className="page-subtitle">{ru.internship.subtitle}</p>
      </div>
      <div className="space-y-5">
        {internships.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center text-muted-foreground">
              {ru.internship.empty}
            </CardContent>
          </Card>
        ) : null}
        {internships.map((item) => (
          <Card key={item.id}>
            <CardContent className="p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex items-start gap-4">
                  <span className="rounded-xl bg-primary/10 p-3 text-primary">
                    <BriefcaseBusiness className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-bold">{item.positionTitle}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.employerName} · {formatDate(item.dateFrom)} —{" "}
                      {formatDate(item.dateTo)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {item.overdue ? (
                    <Badge variant="destructive" className="gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      SLA
                    </Badge>
                  ) : null}
                  <StatusBadge
                    description={ru.statusDescriptions.internship[item.status]}
                    label={ru.statusLabels.internship[item.status]}
                  />
                  <Button asChild size="icon" variant="outline">
                    <Link
                      aria-label={`${ru.common.open}: ${item.positionTitle}`}
                      href={`/internships/${item.id}`}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
              <div className="mt-7">
                <StatusStepper status={item.status} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
