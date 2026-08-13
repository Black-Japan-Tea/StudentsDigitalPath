import { CheckCircle2, FileCheck2, Plus } from "lucide-react";
import { StudentSkillOrigin } from "@prisma/client";
import { addStudentSkillAction } from "@/app/(dashboard)/profile/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardContent className="grid gap-4 p-6 lg:grid-cols-2">
            {profile.skills.map((skill) => (
              <div
                className="flex items-center justify-between rounded-xl border border-border p-5"
                key={skill.name}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{skill.name}</p>
                    {skill.verified ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {ru.common.level} {skill.level} / 3
                  </p>
                </div>
                <Badge variant={skill.verified ? "success" : "secondary"}>
                  {skill.verified
                    ? skill.origin === StudentSkillOrigin.EMPLOYER
                      ? ru.profile.verifiedByEmployer
                      : ru.profile.verifiedByDepartment
                    : ru.profile.selfReported}
                </Badge>
              </div>
            ))}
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
              <form action={addStudentSkillAction} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="skillId">{ru.profile.catalogSkill}</Label>
                  <select
                    className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    id="skillId"
                    name="skillId"
                  >
                    <option value="">{ru.profile.newWording}</option>
                    {options.map((skill) => (
                      <option value={skill.id} key={skill.id}>
                        {skill.name}
                      </option>
                    ))}
                  </select>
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
                  <select
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    id="level"
                    name="level"
                    defaultValue="1"
                  >
                    <option value="1">{ru.profile.levelBeginner}</option>
                    <option value="2">{ru.profile.levelWorking}</option>
                    <option value="3">{ru.profile.levelAdvanced}</option>
                  </select>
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
              </form>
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
