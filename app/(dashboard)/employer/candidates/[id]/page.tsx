import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BriefcaseBusiness,
  EyeOff,
  FolderKanban,
  GraduationCap,
  LockKeyhole,
  Mail,
  Phone,
  Send,
  Sparkles,
} from "lucide-react";
import { inviteCandidateAction } from "@/app/(dashboard)/employer/actions";
import { SkillList } from "@/components/profile/skill-list";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import {
  getCandidateDetails,
  listEmployerVacancies,
} from "@/lib/repositories/employer-repository";
import { requireUser } from "@/lib/session";
import { personInitials } from "@/lib/format/initials";
import { ru } from "@/locales/ru";

interface CandidatePageProps {
  params: Promise<{ id: string }>;
}
export default async function CandidatePage({
  params,
}: CandidatePageProps): Promise<React.ReactElement> {
  const { id } = await params;
  const user = await requireUser();
  const [candidate, vacancies] = await Promise.all([
    getCandidateDetails(user, id),
    listEmployerVacancies(user),
  ]);
  return (
    <div className="page-shell space-y-6">
      <Button asChild variant="ghost">
        <Link href="/employer/candidates">
          <ArrowLeft className="h-4 w-4" />
          {ru.common.back}
        </Link>
      </Button>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardContent className="flex flex-col gap-5 p-7 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10 text-2xl font-bold text-primary">
                {candidate.hiddenSections.includes("identity") ? (
                  <LockKeyhole className="h-6 w-6" />
                ) : candidate.displayName ? (
                  personInitials(candidate.displayName)
                ) : (
                  <LockKeyhole className="h-6 w-6" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold">{candidate.displayName}</h1>
                <p className="mt-2 text-muted-foreground">
                  {candidate.program?.title} · {candidate.course}{" "}
                  {ru.common.courseSuffix} · {candidate.groupCode}
                </p>
                {candidate.contacts ? (
                  <p className="mt-3 text-sm font-medium text-success">
                    {ru.employer.contactsUnlocked}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
          {candidate.hiddenSections.length > 0 ? (
            <div className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning-foreground">
              <EyeOff className="h-5 w-5" />
              {ru.profile.hiddenByPrivacy}
            </div>
          ) : null}
          <div className="grid gap-6 lg:grid-cols-2">
            {candidate.contacts ? (
              <InfoCard title={ru.employer.contacts} icon={Mail}>
                <div className="space-y-3 text-sm">
                  {candidate.contacts.email ? (
                    <p className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-primary" />
                      <a
                        className="hover:text-primary"
                        href={`mailto:${candidate.contacts.email}`}
                      >
                        {candidate.contacts.email}
                      </a>
                    </p>
                  ) : null}
                  {candidate.contacts.phone ? (
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-primary" />
                      <a
                        className="hover:text-primary"
                        href={`tel:${candidate.contacts.phone}`}
                      >
                        {candidate.contacts.phone}
                      </a>
                    </p>
                  ) : null}
                </div>
              </InfoCard>
            ) : null}
            {candidate.skills ? (
              <InfoCard title={ru.profile.skills} icon={Sparkles}>
                <SkillList skills={candidate.skills} />
              </InfoCard>
            ) : null}
            {candidate.projects ? (
              <InfoCard title={ru.profile.projects} icon={FolderKanban}>
                {candidate.projects.map((project) => (
                  <div className="mb-4" key={project.title}>
                    <p className="font-semibold">{project.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {project.description}
                    </p>
                  </div>
                ))}
              </InfoCard>
            ) : null}
            {candidate.experience ? (
              <InfoCard title={ru.profile.experience} icon={BriefcaseBusiness}>
                {candidate.experience.map((item) => (
                  <p
                    className="mb-3 text-sm"
                    key={`${item.employer}-${item.title}`}
                  >
                    {item.title} · {item.employer}
                  </p>
                ))}
              </InfoCard>
            ) : null}
            {candidate.achievements ? (
              <InfoCard title={ru.profile.achievements} icon={Award}>
                {candidate.achievements.map((item) => (
                  <p className="mb-3 text-sm" key={item.title}>
                    {item.title}
                  </p>
                ))}
              </InfoCard>
            ) : null}
          </div>
        </div>
        <aside>
          <Card className="sticky top-28">
            <CardHeader>
              <CardTitle>{ru.employer.inviteToPractice}</CardTitle>
            </CardHeader>
            <CardContent>
              <MutationForm action={inviteCandidateAction} className="space-y-4">
                <input type="hidden" name="studentId" value={candidate.id} />
                <div className="space-y-2">
                  <Label htmlFor="vacancyId">{ru.employer.vacancy}</Label>
                  <SelectField
                    ariaLabel={ru.employer.vacancy}
                    defaultValue={vacancies[0]?.id ?? ""}
                    id="vacancyId"
                    name="vacancyId"
                    options={vacancies.map((vacancy) => ({
                      value: vacancy.id,
                      label: vacancy.title,
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">{ru.employer.message}</Label>
                  <textarea
                    className="min-h-36 w-full rounded-lg border border-input bg-background p-3 text-sm"
                    id="message"
                    name="message"
                    defaultValue={ru.employer.invitationDefault}
                  />
                </div>
                <Button className="w-full" type="submit">
                  <Send className="h-4 w-4" />
                  {ru.employer.invite}
                </Button>
              </MutationForm>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                {ru.employer.contactsStayHidden}
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
function InfoCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof GraduationCap;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
