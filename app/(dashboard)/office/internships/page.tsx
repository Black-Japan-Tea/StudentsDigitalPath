import Link from "next/link";
import { InternshipStatus } from "@prisma/client";
import { ArrowRight, Download, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  internshipFilterOptions,
  listInternships,
} from "@/lib/repositories/internship-query-repository";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { ru } from "@/locales/ru";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function OfficeInternshipsPage({
  searchParams,
}: Props): Promise<React.ReactElement> {
  const user = await requireUser();
  const query = await searchParams;
  const value = (name: string): string | undefined =>
    typeof query[name] === "string" ? query[name] : undefined;
  const status = Object.values(InternshipStatus).find(
    (item) => item === value("status"),
  );
  const filters = {
    status,
    facultyId: value("facultyId"),
    employerId: value("employerId"),
  };
  const [items, options] = await Promise.all([
    listInternships(user, filters),
    internshipFilterOptions(user),
  ]);
  const exportParams = new URLSearchParams();
  if (filters.status) exportParams.set("status", filters.status);
  if (filters.facultyId) exportParams.set("facultyId", filters.facultyId);
  if (filters.employerId) exportParams.set("employerId", filters.employerId);
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="page-heading">{ru.office.internshipsTitle}</h1>
          <p className="page-subtitle">{ru.office.internshipsSubtitle}</p>
        </div>
        <Button asChild variant="outline">
          <a href={`/api/office/internships/export?${exportParams.toString()}`}>
            <Download className="h-4 w-4" />
            {ru.common.exportXlsx}
          </a>
        </Button>
      </div>
      <Card>
        <CardContent className="p-6">
          <form className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
            <select
              className="h-11 rounded-lg border border-input bg-background px-3"
              name="status"
              defaultValue={filters.status ?? ""}
            >
              <option value="">{ru.office.allStatuses}</option>
              {Object.values(InternshipStatus).map((item) => (
                <option value={item} key={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              className="h-11 rounded-lg border border-input bg-background px-3"
              name="facultyId"
              defaultValue={filters.facultyId ?? ""}
            >
              <option value="">{ru.office.allFaculties}</option>
              {options.faculties.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              className="h-11 rounded-lg border border-input bg-background px-3"
              name="employerId"
              defaultValue={filters.employerId ?? ""}
            >
              <option value="">{ru.office.allEmployers}</option>
              {options.employers.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <Button type="submit">
              <Filter className="h-4 w-4" />
              {ru.common.apply}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="overflow-x-auto p-6">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-3 py-3">{ru.common.student}</th>
                <th className="px-3 py-3">{ru.common.employer}</th>
                <th className="px-3 py-3">{ru.common.faculty}</th>
                <th className="px-3 py-3">{ru.common.status}</th>
                <th className="px-3 py-3">{ru.common.period}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr className="border-b border-border" key={item.id}>
                  <td className="px-3 py-4">
                    <p className="font-semibold">{item.studentName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.positionTitle}
                    </p>
                  </td>
                  <td className="px-3 py-4">{item.employerName}</td>
                  <td className="px-3 py-4">{item.facultyName}</td>
                  <td className="px-3 py-4">
                    <Badge variant={item.overdue ? "destructive" : "default"}>
                      {ru.statusLabels.internship[item.status]}
                    </Badge>
                  </td>
                  <td className="px-3 py-4">
                    {formatDate(item.dateFrom)} — {formatDate(item.dateTo)}
                  </td>
                  <td>
                    <Button asChild size="icon" variant="ghost">
                      <Link href={`/office/internships/${item.id}`}>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
