import { FileCheck2, Plus } from "lucide-react";
import { StudentSkillOrigin } from "@prisma/client";
import { addStudentSkillAction } from "@/app/(dashboard)/profile/actions";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { StatusBadge } from "@/components/ui/status-badge";
import { SkillVerificationMark } from "@/components/profile/skill-list";
import { skillLevelLabel } from "@/lib/profile/skill-level";
import {
  getOwnProfile,
  skillFormOptions,
} from "@/lib/repositories/profile-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";

export default async function SkillsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const [{ profile }, options] = await Promise.all([
    getOwnProfile(user),
    skillFormOptions(user),
  ]);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.profile.skills}</h1>
        <p className="page-subtitle">{ru.profile.skillsSubtitle}</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="min-w-0">
          <CardContent className="grid gap-4 p-6 2xl:grid-cols-2">
            {profile.skills.map((skill) => {
              const statusLabel = skill.verified
                ? skill.origin === StudentSkillOrigin.EMPLOYER
                  ? ru.profile.verifiedByEmployer
                  : ru.profile.verifiedByDepartment
                : ru.profile.selfReported;

              return (
                <div
                  className="flex min-h-28 flex-wrap items-center justify-between gap-4 rounded-xl border border-border p-5"
                  key={skill.name}
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{skill.name}</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {ru.common.level}: {skillLevelLabel(skill.level)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {skill.verified ? (
                      <SkillVerificationMark origin={skill.origin} />
                    ) : null}
                    <StatusBadge
                      className="gap-1.5 whitespace-nowrap"
                      description={
                        skill.verified
                          ? skill.origin === StudentSkillOrigin.EMPLOYER
                            ? ru.profile.verifiedByEmployerHelp
                            : ru.profile.verifiedByDepartmentHelp
                          : ru.profile.selfReportedHelp
                      }
                      label={statusLabel}
                      variant={skill.verified ? "success" : "secondary"}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                {ru.profile.addSkill}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MutationForm action={addStudentSkillAction} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="skillId">{ru.profile.catalogSkill}</Label>
                  <SelectField
                    ariaLabel={ru.profile.catalogSkill}
                    id="skillId"
                    name="skillId"
                    options={[
                      { value: "", label: ru.profile.newWording },
                      ...options.map((skill) => ({
                        value: skill.id,
                        label: skill.name,
                      })),
                    ]}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rawText">{ru.profile.newWording}</Label>
                  <Input
                    id="rawText"
                    name="rawText"
                    placeholder={ru.profile.newWordingHint}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="level">{ru.common.level}</Label>
                  <SelectField
                    ariaLabel={ru.common.level}
                    defaultValue="1"
                    id="level"
                    name="level"
                    options={[
                      { value: "1", label: ru.profile.levelBeginner },
                      { value: "2", label: ru.profile.levelWorking },
                      { value: "3", label: ru.profile.levelAdvanced },
                    ]}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="evidenceUrl">{ru.profile.evidenceLink}</Label>
                  <Input
                    id="evidenceUrl"
                    name="evidenceUrl"
                    type="url"
                    placeholder="https://…"
                  />
                </div>
                <Button className="w-full" type="submit">
                  {ru.profile.addSkill}
                </Button>
              </MutationForm>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileCheck2 className="h-5 w-5 text-primary" />
                {ru.profile.evidence}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {ru.profile.evidenceHint}
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
