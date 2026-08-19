import Link from "next/link";
import { InternshipStatus } from "@prisma/client";
import { ArrowRight, Download, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SelectField } from "@/components/ui/select-field";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  SortableTableHeader,
  type SortDirection,
} from "@/components/ui/sortable-table-header";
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

const internshipSortKeys = [
  "student",
  "employer",
  "faculty",
  "status",
  "period",
] as const;
type InternshipSortKey = (typeof internshipSortKeys)[number];
const russianCollator = new Intl.Collator("ru", { sensitivity: "base" });

function isInternshipSortKey(
  value: string | undefined,
): value is InternshipSortKey {
  return internshipSortKeys.some((key) => key === value);
}

function compareInternships(
  left: Awaited<ReturnType<typeof listInternships>>[number],
  right: Awaited<ReturnType<typeof listInternships>>[number],
  sort: InternshipSortKey,
): number {
  if (sort === "period") return left.dateFrom.getTime() - right.dateFrom.getTime();
  const leftValue =
    sort === "student"
      ? left.studentName
      : sort === "employer"
        ? left.employerName
        : sort === "faculty"
          ? left.facultyName
          : ru.statusLabels.internship[left.status];
  const rightValue =
    sort === "student"
      ? right.studentName
      : sort === "employer"
        ? right.employerName
        : sort === "faculty"
          ? right.facultyName
          : ru.statusLabels.internship[right.status];
  return russianCollator.compare(leftValue, rightValue);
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
  const sortValue = value("sort");
  const sort: InternshipSortKey = isInternshipSortKey(sortValue)
    ? sortValue
    : "period";
  const direction: SortDirection = value("direction") === "desc" ? "desc" : "asc";
  const [unsortedItems, options] = await Promise.all([
    listInternships(user, filters),
    internshipFilterOptions(user),
  ]);
  const items = unsortedItems.toSorted(
    (left, right) => compareInternships(left, right, sort) * (direction === "asc" ? 1 : -1),
  );
  const exportParams = new URLSearchParams();
  if (filters.status) exportParams.set("status", filters.status);
  if (filters.facultyId) exportParams.set("facultyId", filters.facultyId);
  if (filters.employerId) exportParams.set("employerId", filters.employerId);
  const sortQuery = {
    status: filters.status,
    facultyId: filters.facultyId,
    employerId: filters.employerId,
  };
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
            <SelectField
              ariaLabel={ru.common.status}
              name="status"
              defaultValue={filters.status ?? ""}
              options={[
                { value: "", label: ru.office.allStatuses },
                ...Object.values(InternshipStatus).map((item) => ({
                  value: item,
                  label: ru.statusLabels.internship[item],
                })),
              ]}
            />
            <SelectField
              ariaLabel={ru.common.faculty}
              name="facultyId"
              defaultValue={filters.facultyId ?? ""}
              options={[
                { value: "", label: ru.office.allFaculties },
                ...options.faculties.map((item) => ({
                  value: item.id,
                  label: item.name,
                })),
              ]}
            />
            <SelectField
              ariaLabel={ru.common.employer}
              name="employerId"
              defaultValue={filters.employerId ?? ""}
              options={[
                { value: "", label: ru.office.allEmployers },
                ...options.employers.map((item) => ({
                  value: item.id,
                  label: item.name,
                })),
              ]}
            />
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
                <SortableTableHeader label={ru.common.student} sortKey="student" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <SortableTableHeader label={ru.common.employer} sortKey="employer" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <SortableTableHeader label={ru.common.faculty} sortKey="faculty" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <SortableTableHeader label={ru.common.status} sortKey="status" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <SortableTableHeader label={ru.common.period} sortKey="period" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <th scope="col" />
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
                    <StatusBadge
                      description={ru.statusDescriptions.internship[item.status]}
                      label={ru.statusLabels.internship[item.status]}
                      variant={item.overdue ? "destructive" : "default"}
                    />
                  </td>
                  <td className="px-3 py-4">
                    {formatDate(item.dateFrom)} — {formatDate(item.dateTo)}
                  </td>
                  <td>
                    <Button asChild size="icon" variant="ghost">
                      <Link
                        aria-label={`${ru.common.open}: ${item.studentName}, ${item.positionTitle}`}
                        href={`/office/internships/${item.id}`}
                      >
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
