import Link from "next/link";
import { ChevronLeft, ChevronRight, CircleHelp, UserCog } from "lucide-react";
import { setUserActiveAction } from "@/app/(dashboard)/office/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatLongDateTime } from "@/lib/format/date-time";
import { adminUsers } from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminUsersPage({
  searchParams,
}: Props): Promise<React.ReactElement> {
  const user = await requireUser();
  const params = await searchParams;
  const parsedPage =
    typeof params.page === "string" ? Number.parseInt(params.page, 10) : 1;
  const users = await adminUsers(
    user,
    Number.isFinite(parsedPage) ? parsedPage : 1,
  );
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.admin.usersTitle}</h1>
        <p className="page-subtitle">{ru.admin.usersSubtitle}</p>
      </div>
      <Card>
        <CardContent className="divide-y divide-border p-4 sm:p-6 lg:max-h-[calc(100dvh-18rem)] lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
          {users.items.map((item) => (
            <article
              className="grid gap-4 py-4 md:grid-cols-2 xl:grid-cols-[minmax(16rem,1.2fr)_minmax(18rem,1.4fr)_minmax(13rem,0.8fr)_auto] xl:items-center"
              key={item.id}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <UserCog className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {item.student?.displayName ?? item.email}
                  </p>
                  {item.student ? (
                    <p className="truncate text-xs text-muted-foreground">
                      {item.email}
                    </p>
                  ) : null}
                  <Badge className="mt-2" variant="secondary">
                    {ru.roles[item.role]}
                  </Badge>
                </div>
              </div>

              <div className="min-w-0">
                {item.student ? (
                  <>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <span>{ru.admin.oneCIdentifier}</span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            aria-label={ru.admin.oneCIdentifierHelpLabel}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            type="button"
                          >
                            <CircleHelp aria-hidden className="h-3.5 w-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {ru.admin.oneCIdentifierHelp}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <p className="font-mono text-sm font-semibold text-foreground">
                      {item.student.maskedExtId1C}
                    </p>
                    <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
                      {item.student.faculty} · {item.student.program}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {ru.admin.notStudentAccount}
                  </p>
                )}
              </div>

              <dl className="grid gap-2 text-xs">
                <div>
                  <dt className="text-muted-foreground">
                    {ru.admin.createdAt}
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {formatLongDateTime(item.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">
                    {ru.admin.lastLoginAt}
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {item.lastLoginAt
                      ? formatLongDateTime(item.lastLoginAt)
                      : ru.admin.neverLoggedIn}
                  </dd>
                </div>
              </dl>

              <div className="flex items-center justify-between gap-3 md:justify-end">
                <Badge variant={item.active ? "success" : "destructive"}>
                  {item.active ? ru.common.active : ru.common.inactive}
                </Badge>
                <MutationForm action={setUserActiveAction}>
                  <input type="hidden" name="userId" value={item.id} />
                  <input
                    type="hidden"
                    name="active"
                    value={String(!item.active)}
                  />
                  <Button size="sm" variant="outline" type="submit">
                    {item.active ? ru.common.disable : ru.common.enable}
                  </Button>
                </MutationForm>
              </div>
            </article>
          ))}
        </CardContent>
      </Card>
      <nav
        aria-label={ru.admin.pagination}
        className="flex items-center justify-between gap-4"
      >
        <Button asChild={users.page > 1} disabled={users.page <= 1} variant="outline">
          {users.page > 1 ? (
            <Link href={`/admin/users?page=${users.page - 1}`}>
              <ChevronLeft className="h-4 w-4" />
              {ru.admin.previousPage}
            </Link>
          ) : (
            <span>
              <ChevronLeft className="h-4 w-4" />
              {ru.admin.previousPage}
            </span>
          )}
        </Button>
        <p className="text-sm text-muted-foreground">
          {ru.admin.page} {users.page} {ru.admin.pageOf} {users.totalPages} ·{" "}
          {users.total} {ru.admin.usersCountSuffix}
        </p>
        <Button
          asChild={users.page < users.totalPages}
          disabled={users.page >= users.totalPages}
          variant="outline"
        >
          {users.page < users.totalPages ? (
            <Link href={`/admin/users?page=${users.page + 1}`}>
              {ru.admin.nextPage}
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span>
              {ru.admin.nextPage}
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </Button>
      </nav>
    </div>
  );
}
