import Link from "next/link";
import { VacancySource } from "@prisma/client";
import {
  Bookmark,
  MapPin,
  MonitorSmartphone,
  WalletCards,
} from "lucide-react";
import { toggleSavedVacancyAction } from "@/app/(dashboard)/vacancies/actions";
import { MatchRing } from "@/components/vacancies/match-ring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent } from "@/components/ui/card";
import type { VacancyListItem } from "@/lib/repositories/vacancy-repository";
import { formatRub } from "@/lib/utils";
import { ru } from "@/locales/ru";
import { organizationInitial } from "@/lib/format/initials";

function sourceLabel(source: VacancySource): string {
  if (source === VacancySource.PARTNER) return ru.vacancies.partnerSource;
  if (source === VacancySource.HH) return ru.vacancies.hhSource;
  return ru.vacancies.trudSource;
}

export function VacancyCard({
  vacancy,
}: {
  vacancy: VacancyListItem;
}): React.ReactElement {
  const salary = vacancy.salaryFromRub
    ? `${ru.vacancies.salaryPrefix} ${formatRub(vacancy.salaryFromRub)}`
    : ru.vacancies.salaryNotSpecified;
  return (
    <Card className="transition-transform hover:-translate-y-0.5">
      <CardContent className="p-6">
        <div className="flex items-start gap-5">
          <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xl font-bold text-primary sm:flex">
            {organizationInitial(vacancy.company)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div>
                <div className="flex flex-wrap gap-2">
                  <Badge
                    variant={
                      vacancy.source === VacancySource.PARTNER
                        ? "default"
                        : "secondary"
                    }
                  >
                    {sourceLabel(vacancy.source)}
                  </Badge>
                  {vacancy.isPartner ? (
                    <Badge variant="success">
                      {ru.vacancies.academyPartner}
                    </Badge>
                  ) : null}
                </div>
                <Link
                  className="mt-3 block text-xl font-bold hover:text-primary"
                  href={`/vacancies/${vacancy.id}`}
                >
                  {vacancy.title}
                </Link>
                <p className="mt-1 font-medium text-muted-foreground">
                  {vacancy.company}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <MatchRing score={vacancy.score} />
                <MutationForm action={toggleSavedVacancyAction}>
                  <input type="hidden" name="vacancyId" value={vacancy.id} />
                  <Button
                    size="icon"
                    variant="outline"
                    type="submit"
                    aria-label={
                      vacancy.isSaved ? ru.vacancies.saved : ru.vacancies.save
                    }
                  >
                    <Bookmark
                      className={`h-4 w-4 ${vacancy.isSaved ? "fill-current" : ""}`}
                    />
                  </Button>
                </MutationForm>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-sm text-muted-foreground">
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
            <div className="mt-5 flex flex-wrap gap-2">
              {vacancy.requiredSkills.slice(0, 4).map((skill) => (
                <Badge variant="outline" key={skill}>
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
