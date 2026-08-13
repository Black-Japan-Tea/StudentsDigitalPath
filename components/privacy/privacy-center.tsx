import {
  Building2,
  Check,
  Eye,
  EyeOff,
  Globe2,
  GraduationCap,
  LockKeyhole,
  ShieldCheck,
  UserRoundSearch,
} from "lucide-react";
import { PrivacyMode } from "@prisma/client";
import {
  revokePartnerSharingAction,
  updatePrivacyModeAction,
  updateSectionAction,
} from "@/app/(dashboard)/privacy/actions";
import { EmployerVisibleProfile } from "@/components/profile/profile-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PrivacyDashboard } from "@/lib/repositories/privacy-repository";
import type { PrivacyAudience, ProfileSectionKey } from "@/lib/privacy/types";
import { formatDate } from "@/lib/utils";
import { ru } from "@/locales/ru";

const modes = [
  {
    value: PrivacyMode.PUBLIC,
    label: ru.privacy.PUBLIC,
    description: ru.privacy.publicDescription,
    icon: Globe2,
  },
  {
    value: PrivacyMode.ANONYMOUS,
    label: ru.privacy.ANONYMOUS,
    description: ru.privacy.anonymousDescription,
    icon: UserRoundSearch,
  },
  {
    value: PrivacyMode.PRIVATE,
    label: ru.privacy.PRIVATE,
    description: ru.privacy.privateDescription,
    icon: LockKeyhole,
  },
] as const;

const sectionLabels: Readonly<Record<ProfileSectionKey, string>> = {
  ...ru.privacy.sections,
};

const audiences: readonly {
  key: PrivacyAudience;
  label: string;
  icon: typeof GraduationCap;
}[] = [
  { key: "staff", label: ru.privacy.staff, icon: GraduationCap },
  { key: "partners", label: ru.privacy.partners, icon: Building2 },
  { key: "public", label: ru.privacy.publicAudience, icon: Globe2 },
];

export function PrivacyCenter({
  data,
}: {
  data: PrivacyDashboard;
}): React.ReactElement {
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.privacy.title}</h1>
        <p className="page-subtitle">{ru.privacy.subtitle}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {modes.map((mode) => {
          const active = data.mode === mode.value;
          return (
            <form action={updatePrivacyModeAction} key={mode.value}>
              <input type="hidden" name="mode" value={mode.value} />
              <button
                type="submit"
                className={`flex h-full min-h-36 w-full items-start gap-4 rounded-xl border p-5 text-left transition-colors ${
                  active
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border bg-card hover:border-primary/40"
                }`}
              >
                <span
                  className={`rounded-lg p-3 ${active ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"}`}
                >
                  <mode.icon className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{mode.label}</span>
                    {active ? <Check className="h-5 w-5 text-primary" /> : null}
                  </span>
                  <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">
                    {mode.description}
                  </span>
                </span>
              </button>
            </form>
          );
        })}
      </div>
      {data.mode === PrivacyMode.CUSTOM ? (
        <Badge variant="warning">{ru.privacy.CUSTOM}</Badge>
      ) : null}

      <div className="grid gap-6 2xl:grid-cols-[1.35fr_0.65fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              {ru.privacy.section}
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  <th className="border-b border-border px-4 py-3 text-left font-medium text-muted-foreground">
                    {ru.privacy.section}
                  </th>
                  {audiences.map((audience) => (
                    <th
                      className="border-b border-border px-4 py-3 text-center font-medium text-muted-foreground"
                      key={audience.key}
                    >
                      <span className="inline-flex items-center gap-2">
                        <audience.icon className="h-4 w-4" />
                        {audience.label}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(sectionLabels).map(([rawSection, label]) => {
                  const section = rawSection as ProfileSectionKey;
                  return (
                    <tr key={section}>
                      <td className="border-b border-border px-4 py-4 font-medium">
                        {label}
                      </td>
                      {audiences.map((audience) => {
                        const visible = data.sections[section][audience.key];
                        return (
                          <td
                            className="border-b border-border px-4 py-3 text-center"
                            key={audience.key}
                          >
                            <form action={updateSectionAction}>
                              <input
                                type="hidden"
                                name="section"
                                value={section}
                              />
                              <input
                                type="hidden"
                                name="audience"
                                value={audience.key}
                              />
                              <input
                                type="hidden"
                                name="visible"
                                value={String(!visible)}
                              />
                              <button
                                type="submit"
                                aria-label={`${label}: ${audience.label}`}
                                className={`inline-flex h-8 w-12 items-center rounded-full border-4 border-transparent transition-colors ${visible ? "justify-end bg-success" : "justify-start bg-secondary"}`}
                              >
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-sm">
                                  {visible ? (
                                    <Eye className="h-3.5 w-3.5 text-success" />
                                  ) : (
                                    <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                                  )}
                                </span>
                              </button>
                            </form>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{ru.profile.employerView}</CardTitle>
            </CardHeader>
            <CardContent>
              {data.employerPreview ? (
                <EmployerVisibleProfile profile={data.employerPreview} />
              ) : (
                <div className="rounded-xl bg-secondary/60 p-5 text-center">
                  <LockKeyhole className="mx-auto h-7 w-7 text-muted-foreground" />
                  <p className="mt-3 text-sm font-medium">
                    {ru.privacy.privateDescription}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{ru.privacy.partnerConsent}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between gap-4">
                <Badge
                  variant={
                    data.partnerConsentActive ? "success" : "destructive"
                  }
                >
                  {data.partnerConsentActive
                    ? ru.privacy.consentActive
                    : ru.privacy.consentRevoked}
                </Badge>
                {data.partnerConsentActive ? (
                  <form action={revokePartnerSharingAction}>
                    <Button type="submit" variant="outline">
                      {ru.privacy.revokeConsent}
                    </Button>
                  </form>
                ) : null}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                {ru.privacy.revokeImpact}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{ru.privacy.accessLog}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {ru.privacy.accessLogSubtitle}
          </p>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {data.accessLog.length > 0 ? (
              data.accessLog.map((item) => (
                <div
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  key={item.id}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Building2 className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-medium">{item.company}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(item.at)} ·{" "}
                        {ru.statusLabels.profileAccessContext[item.context]}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.sections.slice(0, 5).map((section) => (
                      <Badge variant="secondary" key={section}>
                        {sectionLabels[section as ProfileSectionKey] ?? section}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {ru.common.noData}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
