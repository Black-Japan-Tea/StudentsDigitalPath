import { FileText, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  SortableTableHeader,
  type SortDirection,
} from "@/components/ui/sortable-table-header";
import { officeStudents } from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";
interface OfficeStudentsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const studentSortKeys = [
  "name",
  "program",
  "course",
  "gpa",
  "completion",
  "resumes",
] as const;
type StudentSortKey = (typeof studentSortKeys)[number];
const russianCollator = new Intl.Collator("ru", { sensitivity: "base" });

function isStudentSortKey(value: string | undefined): value is StudentSortKey {
  return studentSortKeys.some((key) => key === value);
}

function compareStudents(
  left: Awaited<ReturnType<typeof officeStudents>>[number],
  right: Awaited<ReturnType<typeof officeStudents>>[number],
  sort: StudentSortKey,
): number {
  if (sort === "course" || sort === "gpa" || sort === "completion" || sort === "resumes") {
    return left[sort] - right[sort];
  }
  return russianCollator.compare(left[sort], right[sort]);
}

export default async function OfficeStudentsPage({
  searchParams,
}: OfficeStudentsPageProps): Promise<React.ReactElement> {
  const user = await requireUser();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const sortValue = typeof params.sort === "string" ? params.sort : undefined;
  const sort: StudentSortKey = isStudentSortKey(sortValue) ? sortValue : "name";
  const direction: SortDirection = params.direction === "desc" ? "desc" : "asc";
  const students = (await officeStudents(user, query || undefined)).toSorted(
    (left, right) => compareStudents(left, right, sort) * (direction === "asc" ? 1 : -1),
  );
  const sortQuery = { q: query || undefined };
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.office.studentsTitle}</h1>
        <p className="page-subtitle">{ru.office.studentsSubtitle}</p>
      </div>
      <Card>
        <CardHeader>
          <form className="flex max-w-2xl gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-10"
                name="q"
                defaultValue={query}
                placeholder={ru.office.studentSearch}
              />
            </div>
            <Button type="submit">{ru.common.search}</Button>
          </form>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <SortableTableHeader label={ru.common.student} sortKey="name" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <SortableTableHeader label={ru.common.program} sortKey="program" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <SortableTableHeader label={ru.profile.course} sortKey="course" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <SortableTableHeader label={ru.profile.gpa} sortKey="gpa" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <SortableTableHeader label={ru.profile.title} sortKey="completion" activeSort={sort} activeDirection={direction} query={sortQuery} />
                <SortableTableHeader label={ru.office.resumeCount} sortKey="resumes" activeSort={sort} activeDirection={direction} query={sortQuery} />
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr className="border-b border-border" key={student.id}>
                  <td className="px-3 py-4">
                    <p className="font-semibold">{student.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {student.extId1C} · {student.faculty}
                    </p>
                  </td>
                  <td className="px-3 py-4">{student.program}</td>
                  <td className="px-3 py-4">{student.course}</td>
                  <td className="px-3 py-4">{student.gpa.toFixed(2)}</td>
                  <td className="px-3 py-4">
                    <div className="flex items-center gap-3">
                      <Progress className="w-28" value={student.completion} />
                      <span>{student.completion}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-4">
                    <Badge
                      variant={student.resumes ? "success" : "secondary"}
                      className="gap-1"
                    >
                      <FileText className="h-3 w-3" />
                      {student.resumes}
                    </Badge>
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
