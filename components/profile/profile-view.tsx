import {
  Award,
  BookOpenCheck,
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  FolderKanban,
  GraduationCap,
  Languages,
  Mail,
  Phone,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { StudentSkillOrigin } from "@prisma/client";
import {
  addStudentAchievementAction,
  addStudentProjectAction,
  deleteOwnProfileItemAction,
} from "@/app/(dashboard)/profile/actions";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SourceBadge } from "@/components/profile/source-badge";
import type {
  StudentProfileData,
  VisibleStudentProfile,
} from "@/lib/privacy/types";
import { ru } from "@/locales/ru";

interface OwnProfileProps {
  profile: StudentProfileData;
  completion: number;
}

export function OwnProfile({
  profile,
  completion,
}: OwnProfileProps): React.ReactElement {
  const fullName = [profile.lastName, profile.firstName, profile.middleName]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
        <div>
          <h1 className="page-heading">{ru.profile.title}</h1>
          <p className="page-subtitle">{ru.profile.subtitle}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/privacy?preview=partners">
            <Eye className="h-4 w-4" />
            {ru.profile.employerView}
          </Link>
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-primary via-primary to-accent" />
        <CardContent className="grid gap-8 p-7 xl:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-3xl font-bold text-primary">
              {ru.profile.demoInitials}
            </div>
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold">{fullName}</h2>
                <SourceBadge />
              </div>
              <p className="text-muted-foreground">
                {profile.program.title} · {profile.course}{" "}
                {ru.common.courseSuffix} · {profile.groupCode}
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  {profile.personalEmail}
                </span>
                <span className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  {profile.phone}
                </span>
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-secondary/70 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">
                {ru.profile.completion}
              </span>
              <span className="text-2xl font-bold text-primary">
                {completion}%
              </span>
            </div>
            <Progress
              value={completion}
              className="mt-3"
              label={ru.profile.completion}
            />
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              {ru.profile.completionFormula}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <CardTitle>{ru.profile.education}</CardTitle>
              </div>
              <SourceBadge />
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                <DataCell
                  label={ru.common.program}
                  value={`${profile.program.code} · ${profile.program.title}`}
                />
                <DataCell
                  label={ru.profile.course}
                  value={`${profile.course}`}
                />
                <DataCell
                  label={ru.profile.gpa}
                  value={profile.gpa.toFixed(2)}
                  accent
                />
              </div>
              <div className="mt-6 divide-y divide-border rounded-lg border border-border">
                {profile.disciplines.map((discipline) => (
                  <div
                    className="flex items-center justify-between px-4 py-3"
                    key={discipline.title}
                  >
                    <span className="text-sm">{discipline.title}</span>
                    <Badge variant="success">{discipline.grade}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <CardTitle>{ru.profile.skills}</CardTitle>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/profile/skills">{ru.profile.addSkill}</Link>
              </Button>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              {profile.skills.map((skill) => (
                <div
                  className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2"
                  key={skill.name}
                >
                  <span className="text-sm font-medium">{skill.name}</span>
                  <span
                    className="flex gap-0.5"
                    aria-label={`${ru.profile.skillLevelAria} ${skill.level}`}
                  >
                    {[1, 2, 3].map((level) => (
                      <span
                        className={`h-1.5 w-3 rounded-full ${level <= skill.level ? "bg-primary" : "bg-secondary"}`}
                        key={level}
                      />
                    ))}
                  </span>
                  {skill.verified ? (
                    <Badge variant="success">
                      {skill.origin === StudentSkillOrigin.EMPLOYER
                        ? ru.profile.verifiedByEmployer
                        : ru.profile.verifiedByDepartment}
                    </Badge>
                  ) : null}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FolderKanban className="h-5 w-5" />
                </div>
                <CardTitle>{ru.profile.projects}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile.projects.map((project) => (
                <div
                  className="rounded-xl border border-border p-5"
                  key={project.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{project.title}</h3>
                    <div className="flex gap-2">
                      <Badge variant="outline">{project.role}</Badge>
                      <form action={deleteOwnProfileItemAction}>
                        <input type="hidden" name="kind" value="project" />
                        <input type="hidden" name="id" value={project.id} />
                        <Button
                          size="icon"
                          variant="ghost"
                          type="submit"
                          aria-label={ru.profile.deleteProject}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </form>
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>
                </div>
              ))}
              <details className="rounded-xl border border-dashed border-primary/40 p-5">
                <summary className="cursor-pointer list-none font-semibold text-primary">
                  <Plus className="mr-2 inline h-4 w-4" />
                  {ru.profile.addProject}
                </summary>
                <form
                  action={addStudentProjectAction}
                  className="mt-4 space-y-3"
                >
                  <input
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    name="title"
                    placeholder={ru.common.title}
                    required
                  />
                  <input
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    name="role"
                    placeholder={ru.profile.projectRole}
                    required
                  />
                  <textarea
                    className="min-h-28 w-full rounded-lg border border-input bg-background p-3"
                    name="description"
                    placeholder={ru.profile.projectResult}
                    required
                  />
                  <input
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    name="url"
                    type="url"
                    placeholder={ru.profile.optionalLink}
                  />
                  <Button type="submit">{ru.profile.saveProject}</Button>
                </form>
              </details>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Languages className="h-5 w-5" />
                </div>
                <CardTitle>{ru.profile.languages}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.languages.map((language) => (
                <div
                  className="flex items-center justify-between rounded-lg bg-secondary/60 px-4 py-3"
                  key={language.language}
                >
                  <span className="font-medium">{language.language}</span>
                  <div className="flex items-center gap-2">
                    <Badge>{language.level}</Badge>
                    {language.verified ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : null}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Award className="h-5 w-5" />
                </div>
                <CardTitle>{ru.profile.achievements}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile.achievements.map((achievement) => (
                <div
                  className="flex items-start justify-between gap-2 border-l-2 border-accent pl-4"
                  key={achievement.id}
                >
                  <div>
                    <p className="font-medium">{achievement.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {ru.statusLabels.achievement[achievement.type]}
                    </p>
                  </div>
                  <form action={deleteOwnProfileItemAction}>
                    <input type="hidden" name="kind" value="achievement" />
                    <input type="hidden" name="id" value={achievement.id} />
                    <Button
                      size="icon"
                      variant="ghost"
                      type="submit"
                      aria-label={ru.profile.deleteAchievement}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </form>
                </div>
              ))}
              <details className="rounded-lg border border-dashed border-primary/40 p-4">
                <summary className="cursor-pointer list-none text-sm font-semibold text-primary">
                  <Plus className="mr-2 inline h-4 w-4" />
                  {ru.profile.addAchievement}
                </summary>
                <form
                  action={addStudentAchievementAction}
                  className="mt-4 space-y-3"
                >
                  <input
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    name="title"
                    placeholder={ru.common.title}
                    required
                  />
                  <select
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    name="type"
                  >
                    <option value="OLYMPIAD">{ru.profile.olympiad}</option>
                    <option value="CONFERENCE">{ru.profile.conference}</option>
                    <option value="CASE_CHAMPIONSHIP">
                      {ru.profile.caseChampionship}
                    </option>
                    <option value="VOLUNTEER">{ru.profile.volunteering}</option>
                    <option value="OTHER">{ru.profile.other}</option>
                  </select>
                  <input
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    name="date"
                    type="date"
                    required
                  />
                  <input
                    className="h-11 w-full rounded-lg border border-input bg-background px-3"
                    name="evidenceUrl"
                    type="url"
                    placeholder={ru.profile.evidenceLink}
                  />
                  <Button type="submit">{ru.profile.saveAchievement}</Button>
                </form>
              </details>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <BookOpenCheck className="h-5 w-5" />
                </div>
                <CardTitle>{ru.profile.works}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile.works.map((work) => (
                <div key={work.title}>
                  <p className="font-medium">{work.title}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <SourceBadge />
                    {work.grade ? (
                      <Badge variant="success">{work.grade}</Badge>
                    ) : null}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          {profile.experience.length > 0 ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <BriefcaseBusiness className="h-5 w-5" />
                  </div>
                  <CardTitle>{ru.profile.experience}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {profile.experience.map((item) => (
                  <div key={`${item.employer}-${item.title}`}>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.employer}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DataCell({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}): React.ReactElement {
  return (
    <div className="rounded-lg bg-secondary/60 p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={`mt-2 font-semibold ${accent ? "text-2xl text-primary" : "text-sm"}`}
      >
        {value}
      </p>
    </div>
  );
}

export function EmployerVisibleProfile({
  profile,
}: {
  profile: VisibleStudentProfile;
}): React.ReactElement {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary/10 text-xl font-bold text-primary">
          {profile.displayName?.slice(0, 1) ?? ru.profile.studentInitial}
        </div>
        <div>
          <h2 className="text-xl font-bold">{profile.displayName}</h2>
          <p className="text-sm text-muted-foreground">
            {profile.program?.title} · {profile.course} {ru.common.courseSuffix}
          </p>
        </div>
      </div>
      {profile.hiddenSections.length > 0 ? (
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm text-warning-foreground">
          {ru.profile.hiddenByPrivacy}
        </div>
      ) : null}
    </div>
  );
}
