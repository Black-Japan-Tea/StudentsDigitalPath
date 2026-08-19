import { Check, Plus, Search, Sparkles, X } from "lucide-react";
import {
  createSkillAction,
  mapSkillCandidateAction,
  rejectSkillCandidateAction,
  updateSkillAction,
} from "@/app/(dashboard)/office/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormActionButton } from "@/components/forms/form-action-button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { officeSkills } from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";

const categories = ["HARD", "SOFT", "DIGITAL", "LANGUAGE", "DOMAIN"] as const;

interface OfficeSkillsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function OfficeSkillsPage({
  searchParams,
}: OfficeSkillsPageProps): Promise<React.ReactElement> {
  const user = await requireUser();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const { skills, candidates } = await officeSkills(user, query || undefined);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.office.skillsTitle}</h1>
        <p className="page-subtitle">{ru.office.skillsSubtitle}</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <form className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-10"
                  defaultValue={query}
                  name="q"
                  placeholder={ru.office.skillSearch}
                />
              </div>
              <Button type="submit">{ru.common.search}</Button>
            </form>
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
                <MutationForm
                  action={updateSkillAction}
                  className="mt-4 grid gap-3 md:grid-cols-2"
                >
                  <input type="hidden" name="id" value={skill.id} />
                  <Input name="name" defaultValue={skill.name} required />
                  <SelectField
                    ariaLabel={ru.office.category}
                    name="category"
                    defaultValue={skill.category}
                    options={categories.map((category) => ({
                      value: category,
                      label: ru.statusLabels.skillCategory[category],
                    }))}
                  />
                  <Input
                    className="md:col-span-2"
                    name="aliases"
                    defaultValue={skill.aliases.join(", ")}
                  />
                  <SelectField
                    ariaLabel={ru.common.status}
                    name="isActive"
                    defaultValue={String(skill.active)}
                    options={[
                      { value: "true", label: ru.common.active },
                      { value: "false", label: ru.common.hidden },
                    ]}
                  />
                  <FormActionButton feedback="saved" type="submit">
                    <Check className="h-4 w-4" />
                    {ru.common.save}
                  </FormActionButton>
                </MutationForm>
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
              <MutationForm action={createSkillAction} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{ru.common.title}</Label>
                  <Input id="name" name="name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">{ru.office.category}</Label>
                  <SelectField
                    ariaLabel={ru.office.category}
                    defaultValue={categories[0]}
                    id="category"
                    name="category"
                    options={categories.map((category) => ({
                      value: category,
                      label: ru.statusLabels.skillCategory[category],
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="aliases">{ru.office.aliases}</Label>
                  <Input id="aliases" name="aliases" />
                </div>
                <Button className="w-full" type="submit">
                  <Sparkles className="h-4 w-4" />
                  {ru.profile.addSkill}
                </Button>
              </MutationForm>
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
                  <MutationForm
                    action={mapSkillCandidateAction}
                    className="mt-3 space-y-2"
                  >
                    <input
                      type="hidden"
                      name="candidateId"
                      value={candidate.id}
                    />
                    <SelectField
                      ariaLabel={ru.office.map}
                      className="h-10"
                      defaultValue={skills[0]?.id ?? ""}
                      name="skillId"
                      options={skills.map((skill) => ({
                        value: skill.id,
                        label: skill.name,
                      }))}
                    />
                    <Button className="w-full" size="sm" type="submit">
                      <Check className="h-4 w-4" />
                      {ru.office.map}
                    </Button>
                  </MutationForm>
                  <MutationForm action={rejectSkillCandidateAction} className="mt-2">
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
                  </MutationForm>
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
