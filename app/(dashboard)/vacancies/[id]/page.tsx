import Link from "next/link";
import { VacancySource } from "@prisma/client";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MonitorSmartphone,
  ShieldCheck,
  WalletCards,
  XCircle,
} from "lucide-react";
import { applyToVacancyAction } from "@/app/(dashboard)/vacancies/actions";
import { SkillVerificationMark } from "@/components/profile/skill-list";
import { MatchRing } from "@/components/vacancies/match-ring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { getVacancyForStudent } from "@/lib/repositories/vacancy-repository";
import { requireUser } from "@/lib/session";
import { formatRub } from "@/lib/utils";
import { ru } from "@/locales/ru";

interface VacancyPageProps {
  params: Promise<{ id: string }>;
}

export default async function VacancyPage({
  params,
}: VacancyPageProps): Promise<React.ReactElement> {
  const { id } = await params;
  const user = await requireUser();
  const vacancy = await getVacancyForStudent(user, id);
  const salary = vacancy.salaryFromRub
    ? `${formatRub(vacancy.salaryFromRub)} — ${vacancy.salaryToRub ? formatRub(vacancy.salaryToRub) : ""}`
    : ru.vacancies.salaryNotSpecified;
  const verifiedSkillOrigins = new Map(
    vacancy.verifiedProfileSkills.map((skill) => [skill.name, skill.origin]),
  );
  return (
    <div className="page-shell space-y-6">
      <Button asChild variant="ghost">
        <Link href="/vacancies">
          <ArrowLeft className="h-4 w-4" />
          {ru.common.back}
        </Link>
      </Button>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <section className="space-y-6">
          <Card>
            <CardContent className="p-7">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <Badge>
                      {vacancy.source === VacancySource.PARTNER
                        ? ru.vacancies.partnerSource
                        : vacancy.source === VacancySource.HH
                          ? ru.vacancies.hhSource
                          : ru.vacancies.trudSource}
                    </Badge>
                    {vacancy.isPartner ? (
                      <Badge variant="success">
                        {ru.vacancies.academyPartner}
                      </Badge>
                    ) : null}
                  </div>
                  <h1 className="mt-4 text-3xl font-bold tracking-tight">
                    {vacancy.title}
                  </h1>
                  <p className="mt-2 text-lg text-muted-foreground">
                    {vacancy.company}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-5 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      {vacancy.city}
                    </span>
                    <span className="flex items-center gap-2">
                      <MonitorSmartphone className="h-4 w-4" />
                      {ru.statusLabels.workFormat[vacancy.workFormat]}
                    </span>
                    <span className="flex items-center gap-2 font-semibold text-foreground">
                      <WalletCards className="h-4 w-4 text-primary" />
                      {salary}
                    </span>
                  </div>
                </div>
                <MatchRing score={vacancy.score} size="large" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{ru.vacancies.description}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line leading-relaxed text-muted-foreground">
                {vacancy.description}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{ru.vacancies.required}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {vacancy.requiredSkills.map((skill) => {
                const missing = vacancy.match.missingRequired.some(
                  (item) => item.skill === skill,
                );
                const verifiedOrigin = verifiedSkillOrigins.get(skill);
                return (
                  <div
                    className="flex flex-col gap-2 rounded-lg border border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    key={skill}
                  >
                    <span className="flex min-w-0 items-center gap-2 font-medium">
                      <span className="break-words">{skill}</span>
                      {verifiedOrigin ? (
                        <SkillVerificationMark origin={verifiedOrigin} />
                      ) : null}
                    </span>
                    {missing ? (
                      <span className="flex items-center gap-2 self-end text-sm text-destructive sm:self-auto">
                        <XCircle className="h-4 w-4" />
                        {ru.vacancies.strengthen}
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 self-end text-sm text-success sm:self-auto">
                        <CheckCircle2 className="h-4 w-4" />
                        {ru.vacancies.presentInProfile}
                      </span>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>
        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{ru.vacancies.match}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {Object.entries(vacancy.match.breakdown).map(([key, value]) => (
                  <div
                    className="rounded-lg bg-secondary/60 p-3 text-center"
                    key={key}
                  >
                    <p className="text-xs font-semibold text-muted-foreground">
                      {key}
                    </p>
                    <p className="mt-1 text-lg font-bold">
                      {Math.round(value * 100)}%
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-4 rounded-lg bg-primary/5 p-3 text-sm text-primary">
                {vacancy.match.hint}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                {vacancy.source === VacancySource.PARTNER
                  ? ru.vacancies.apply
                  : ru.vacancies.openAtSource}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {vacancy.source !== VacancySource.PARTNER &&
              vacancy.externalUrl ? (
                <Button asChild className="w-full">
                  <a
                    href={vacancy.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {ru.vacancies.goToVacancy}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              ) : vacancy.alreadyApplied ? (
                <div className="rounded-lg bg-success/10 p-4 text-sm font-medium text-success">
                  {ru.vacancies.alreadyApplied}
                </div>
              ) : (
                <MutationForm action={applyToVacancyAction} className="space-y-4">
                  <input type="hidden" name="vacancyId" value={vacancy.id} />
                  <div className="space-y-2">
                    <Label htmlFor="resumeId">{ru.vacancies.resume}</Label>
                    <SelectField
                      ariaLabel={ru.vacancies.resume}
                      defaultValue={vacancy.resumes[0]?.id ?? ""}
                      id="resumeId"
                      name="resumeId"
                      required
                      options={vacancy.resumes.map((resume) => ({
                        value: resume.id,
                        label: `${resume.title} · ${ru.statusLabels.resumeLocale[resume.locale]}`,
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="coverLetter">
                      {ru.vacancies.coverLetter}
                    </Label>
                    <textarea
                      className="min-h-36 w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                      id="coverLetter"
                      name="coverLetter"
                      defaultValue={ru.vacancies.coverLetterDefault}
                      required
                    />
                  </div>
                  <Button className="w-full" type="submit">
                    <ShieldCheck className="h-4 w-4" />
                    {ru.vacancies.apply}
                  </Button>
                </MutationForm>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
