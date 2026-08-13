import Link from "next/link";
import { Archive, ArrowLeft, MapPin, Save, Sparkles } from "lucide-react";
import {
  archiveEmployerVacancyAction,
  updateEmployerVacancyAction,
} from "@/app/(dashboard)/employer/vacancies/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getEmployerVacancy } from "@/lib/repositories/employer-vacancy-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EmployerVacancyPage({
  params,
}: Props): Promise<React.ReactElement> {
  const { id } = await params;
  const user = await requireUser();
  const vacancy = await getEmployerVacancy(user, id);
  return (
    <div className="page-shell space-y-6">
      <Button asChild variant="ghost">
        <Link href="/employer/vacancies">
          <ArrowLeft className="h-4 w-4" />
          {ru.common.back}
        </Link>
      </Button>
      <Card>
        <CardContent className="p-7">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div>
              <Badge variant="warning">
                {ru.statusLabels.vacancy[vacancy.status]}
              </Badge>
              <h1 className="mt-4 text-3xl font-bold">{vacancy.title}</h1>
              <p className="mt-3 flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                {vacancy.city} · {vacancy.workFormat}
              </p>
            </div>
            <form action={archiveEmployerVacancyAction}>
              <input type="hidden" name="id" value={vacancy.id} />
              <Button variant="outline" type="submit">
                <Archive className="h-4 w-4" />
                {ru.employer.archive}
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle>{ru.employer.editing}</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={updateEmployerVacancyAction} className="space-y-4">
              <input type="hidden" name="id" value={vacancy.id} />
              <div className="space-y-2">
                <Label htmlFor="title">{ru.common.title}</Label>
                <Input
                  id="title"
                  name="title"
                  defaultValue={vacancy.title}
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="city">{ru.common.city}</Label>
                  <Input
                    id="city"
                    name="city"
                    defaultValue={vacancy.city}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="workFormat">{ru.common.format}</Label>
                  <select
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    id="workFormat"
                    name="workFormat"
                    defaultValue={vacancy.workFormat}
                  >
                    <option value="ONSITE">{ru.employer.onsite}</option>
                    <option value="HYBRID">{ru.employer.hybrid}</option>
                    <option value="REMOTE">{ru.employer.remote}</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="minGpa">{ru.employer.gpa}</Label>
                  <Input
                    id="minGpa"
                    name="minGpa"
                    type="number"
                    step="0.1"
                    defaultValue={vacancy.minGpa ?? ""}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">{ru.common.description}</Label>
                <textarea
                  className="min-h-48 w-full rounded-lg border border-input bg-background p-3"
                  id="description"
                  name="description"
                  defaultValue={vacancy.description}
                  required
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {ru.employer.remoderationHint}
              </p>
              <Button type="submit">
                <Save className="h-4 w-4" />
                {ru.employer.saveAndModerate}
              </Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              {ru.profile.skills}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {vacancy.skills.map((skill) => (
              <Badge
                variant={skill.required ? "default" : "outline"}
                key={skill.name}
              >
                {skill.name} · {ru.common.level.toLowerCase()} {skill.minLevel}
                {skill.required ? ` · ${ru.employer.requiredSuffix}` : ""}
              </Badge>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
