import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Inbox,
} from "lucide-react";
import { bulkTransitionInternshipsAction } from "@/app/(dashboard)/internships/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { listInbox } from "@/lib/repositories/internship-query-repository";
import { requireUser } from "@/lib/session";
import { formatDeadline } from "@/lib/format/date-time";
import { formatRussianCount } from "@/lib/format/count";
import { ru } from "@/locales/ru";

export default async function OfficeInboxPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const items = await listInbox(user);
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="page-heading">{ru.office.inboxTitle}</h1>
          <p className="page-subtitle">{ru.office.inboxSubtitle}</p>
        </div>
        <Badge className="w-fit gap-2 px-4 py-2">
          <Inbox className="h-4 w-4" />
          {formatRussianCount(items.length, ru.office.inProgressForms)}
        </Badge>
      </div>
      <MutationForm action={bulkTransitionInternshipsAction} className="space-y-4">
        {items.length > 0 ? (
          <div className="flex justify-end">
            <Button type="submit">
              <CheckCircle2 className="h-4 w-4" />
              {ru.office.approveSelected}
            </Button>
          </div>
        ) : null}
        {items.map((item) => (
          <Card key={item.id}>
            <CardContent className="flex flex-col justify-between gap-5 p-6 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <input
                  className="mt-1 h-5 w-5 accent-primary"
                  type="checkbox"
                  name="internshipIds"
                  value={item.id}
                  aria-label={`${ru.office.selectApplication} ${item.studentName}`}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold">
                      {item.studentName} · {item.positionTitle}
                    </h2>
                    <StatusBadge
                      description={ru.statusDescriptions.internship[item.status]}
                      label={ru.statusLabels.internship[item.status]}
                    />
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.employerName} · {item.facultyName}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {item.slaDueAt ? (
                  <span
                    className={`flex items-center gap-2 text-sm font-medium ${item.overdue ? "text-destructive" : "text-muted-foreground"}`}
                  >
                    {item.overdue ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Clock3 className="h-4 w-4" />
                    )}
                    {formatDeadline(item.slaDueAt)}
                  </span>
                ) : null}
                <Button asChild>
                  <Link href={`/office/internships/${item.id}`}>
                    {ru.office.review}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {items.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center text-muted-foreground">
              {ru.office.emptyInbox}
            </CardContent>
          </Card>
        ) : null}
      </MutationForm>
    </div>
  );
}
