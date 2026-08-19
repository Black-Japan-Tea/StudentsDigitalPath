import { InternshipStatus } from "@prisma/client";
import { Star } from "lucide-react";
import {
  assignEmployerSupervisorAction,
  evaluateInternshipAction,
} from "@/app/(dashboard)/internships/actions";
import { InternshipCase } from "@/components/internships/internship-case";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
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
          <MutationForm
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
          </MutationForm>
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
            <MutationForm action={evaluateInternshipAction} className="space-y-5">
              <input type="hidden" name="internshipId" value={internship.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                {internship.vacancySkills.map((skill) => (
                  <div
                    className="rounded-lg border border-border p-4"
                    key={skill.id}
                  >
                    <input type="hidden" name="skillId" value={skill.id} />
                    <Label htmlFor={`score-${skill.id}`}>{skill.name}</Label>
                    <SelectField
                      ariaLabel={skill.name}
                      className="mt-2"
                      defaultValue="4"
                      id={`score-${skill.id}`}
                      name={`score-${skill.id}`}
                      options={[1, 2, 3, 4, 5].map((score) => ({
                        value: String(score),
                        label: String(score),
                      }))}
                    />
                  </div>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="overallScore">
                    {ru.employer.overallScore}
                  </Label>
                  <SelectField
                    ariaLabel={ru.employer.overallScore}
                    defaultValue="4.5"
                    id="overallScore"
                    name="overallScore"
                    options={["3", "4", "4.5", "5"].map((score) => ({
                      value: score,
                      label: score,
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wouldHire">{ru.employer.wouldHire}</Label>
                  <SelectField
                    ariaLabel={ru.employer.wouldHire}
                    defaultValue="true"
                    id="wouldHire"
                    name="wouldHire"
                    options={[
                      { value: "true", label: ru.common.yes },
                      { value: "false", label: ru.common.no },
                    ]}
                  />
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
            </MutationForm>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
