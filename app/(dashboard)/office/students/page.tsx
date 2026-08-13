import { FileText, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { officeStudents } from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";
interface OfficeStudentsPageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function OfficeStudentsPage({
  searchParams,
}: OfficeStudentsPageProps): Promise<React.ReactElement> {
  const user = await requireUser();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const students = await officeStudents(user, query || undefined);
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
                <th className="px-3 py-3">{ru.common.student}</th>
                <th className="px-3 py-3">{ru.common.program}</th>
                <th className="px-3 py-3">{ru.profile.course}</th>
                <th className="px-3 py-3">{ru.profile.gpa}</th>
                <th className="px-3 py-3">{ru.profile.title}</th>
                <th className="px-3 py-3">{ru.resume.title}</th>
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
