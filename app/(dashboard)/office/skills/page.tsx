import { Check, Plus, Search, Sparkles, X } from "lucide-react";
import {
  createSkillAction,
  mapSkillCandidateAction,
  rejectSkillCandidateAction,
  updateSkillAction,
} from "@/app/(dashboard)/office/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { officeSkills } from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";

const categories = ["HARD", "SOFT", "DIGITAL", "LANGUAGE", "DOMAIN"] as const;

export default async function OfficeSkillsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const { skills, candidates } = await officeSkills(user);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.office.skillsTitle}</h1>
        <p className="page-subtitle">{ru.office.skillsSubtitle}</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <div className="relative">
              <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder={ru.office.skillSearch} />
            </div>
          </CardHeader>
          <CardContent className="max-h-[760px] space-y-2 overflow-y-auto">
            {skills.map((skill) => (
              <details
                className="rounded-lg border border-border p-4"
                key={skill.id}
              >
                <summary className="cursor-pointer list-none">
                  <span className="font-medium">{skill.name}</span>
                  <span className="ml-3">
                    <Badge variant="secondary">
                      {ru.statusLabels.skillCategory[skill.category]}
                    </Badge>
                  </span>
                </summary>
                <form
                  action={updateSkillAction}
                  className="mt-4 grid gap-3 md:grid-cols-2"
                >
                  <input type="hidden" name="id" value={skill.id} />
                  <Input name="name" defaultValue={skill.name} required />
                  <select
                    className="h-11 rounded-lg border border-input bg-background px-3"
                    name="category"
                    defaultValue={skill.category}
                  >
                    {categories.map((category) => (
                      <option value={category} key={category}>
                        {ru.statusLabels.skillCategory[category]}
                      </option>
                    ))}
                  </select>
                  <Input
                    className="md:col-span-2"
                    name="aliases"
                    defaultValue={skill.aliases.join(", ")}
                  />
                  <select
                    className="h-11 rounded-lg border border-input bg-background px-3"
                    name="isActive"
                    defaultValue={String(skill.active)}
                  >
                    <option value="true">{ru.common.active}</option>
                    <option value="false">{ru.common.hidden}</option>
                  </select>
                  <Button type="submit">
                    <Check className="h-4 w-4" />
                    {ru.common.save}
                  </Button>
                </form>
              </details>
            ))}
          </CardContent>
        </Card>
        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                {ru.office.newSkill}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form action={createSkillAction} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{ru.common.title}</Label>
                  <Input id="name" name="name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">{ru.office.category}</Label>
                  <select
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    id="category"
                    name="category"
                  >
                    {categories.map((category) => (
                      <option value={category} key={category}>
                        {ru.statusLabels.skillCategory[category]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="aliases">{ru.office.aliases}</Label>
                  <Input id="aliases" name="aliases" />
                </div>
                <Button className="w-full" type="submit">
                  <Sparkles className="h-4 w-4" />
                  {ru.profile.addSkill}
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                {ru.office.moderationQueue} · {candidates.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {candidates.map((candidate) => (
                <div
                  className="rounded-lg border border-border p-4"
                  key={candidate.id}
                >
                  <p className="font-semibold">{candidate.rawText}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ru.statusLabels.skillCandidateSource[candidate.sourceType]} ·{" "}
                    {candidate.sourceId}
                  </p>
                  <form
                    action={mapSkillCandidateAction}
                    className="mt-3 space-y-2"
                  >
                    <input
                      type="hidden"
                      name="candidateId"
                      value={candidate.id}
                    />
                    <select
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      name="skillId"
                    >
                      {skills.map((skill) => (
                        <option value={skill.id} key={skill.id}>
                          {skill.name}
                        </option>
                      ))}
                    </select>
                    <Button className="w-full" size="sm" type="submit">
                      <Check className="h-4 w-4" />
                      {ru.office.map}
                    </Button>
                  </form>
                  <form action={rejectSkillCandidateAction} className="mt-2">
                    <input
                      type="hidden"
                      name="candidateId"
                      value={candidate.id}
                    />
                    <Button
                      className="w-full"
                      size="sm"
                      variant="ghost"
                      type="submit"
                    >
                      <X className="h-4 w-4" />
                      {ru.office.reject}
                    </Button>
                  </form>
                </div>
              ))}
              {candidates.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {ru.office.noUnknownSkills}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
