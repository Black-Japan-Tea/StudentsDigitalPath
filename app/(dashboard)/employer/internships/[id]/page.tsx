import { InternshipStatus } from "@prisma/client";
import { Star } from "lucide-react";
import {
  assignEmployerSupervisorAction,
  evaluateInternshipAction,
} from "@/app/(dashboard)/internships/actions";
import { InternshipCase } from "@/components/internships/internship-case";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { getInternshipDetails } from "@/lib/repositories/internship-query-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";
interface Props {
  params: Promise<{ id: string }>;
}
export default async function EmployerInternshipPage({
  params,
}: Props): Promise<React.ReactElement> {
  const { id } = await params;
  const user = await requireUser();
  const internship = await getInternshipDetails(user, id);
  return (
    <div className="page-shell space-y-6">
      <InternshipCase internship={internship} role={user.role} />
      <Card>
        <CardHeader>
          <CardTitle>{ru.internship.employerSupervisor}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={assignEmployerSupervisorAction}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input type="hidden" name="internshipId" value={internship.id} />
            <div className="flex-1">
              <Label className="sr-only" htmlFor="supervisorName">
                {ru.employer.supervisorFullName}
              </Label>
              <input
                className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                id="supervisorName"
                name="supervisorName"
                defaultValue={internship.employerSupervisorName ?? ""}
                placeholder={ru.employer.supervisorPlaceholder}
                required
              />
            </div>
            <Button type="submit">{ru.employer.assignSupervisor}</Button>
          </form>
        </CardContent>
      </Card>
      {internship.status === InternshipStatus.EVALUATION ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-primary" />
              {ru.internship.evaluation}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form action={evaluateInternshipAction} className="space-y-5">
              <input type="hidden" name="internshipId" value={internship.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                {internship.vacancySkills.map((skill) => (
                  <div
                    className="rounded-lg border border-border p-4"
                    key={skill.id}
                  >
                    <input type="hidden" name="skillId" value={skill.id} />
                    <Label htmlFor={`score-${skill.id}`}>{skill.name}</Label>
                    <select
                      className="mt-2 h-11 w-full rounded-lg border border-input bg-background px-3"
                      id={`score-${skill.id}`}
                      name={`score-${skill.id}`}
                      defaultValue="4"
                    >
                      {[1, 2, 3, 4, 5].map((score) => (
                        <option key={score} value={score}>
                          {score}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="overallScore">
                    {ru.employer.overallScore}
                  </Label>
                  <select
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    id="overallScore"
                    name="overallScore"
                    defaultValue="4.5"
                  >
                    <option value="3">3</option>
                    <option value="4">4</option>
                    <option value="4.5">4.5</option>
                    <option value="5">5</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wouldHire">{ru.employer.wouldHire}</Label>
                  <select
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    id="wouldHire"
                    name="wouldHire"
                  >
                    <option value="true">{ru.common.yes}</option>
                    <option value="false">{ru.common.no}</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="comment">{ru.common.comment}</Label>
                <textarea
                  className="min-h-32 w-full rounded-lg border border-input bg-background p-3"
                  id="comment"
                  name="comment"
                  defaultValue={ru.employer.evaluationDefault}
                />
              </div>
              <Button type="submit">{ru.employer.signEvaluation}</Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
