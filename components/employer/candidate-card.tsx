import Link from "next/link";
import { Eye, GraduationCap, LockKeyhole } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MatchRing } from "@/components/vacancies/match-ring";
import type { CandidateListItem } from "@/lib/repositories/employer-repository";
import { ru } from "@/locales/ru";

export function CandidateCard({
  candidate,
}: {
  candidate: CandidateListItem;
}): React.ReactElement {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xl font-bold text-primary">
            {candidate.anonymous ? (
              <LockKeyhole className="h-5 w-5" />
            ) : (
              candidate.displayName.slice(0, 1)
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold">{candidate.displayName}</h2>
                  {candidate.anonymous ? (
                    <Badge variant="secondary">{ru.privacy.ANONYMOUS}</Badge>
                  ) : null}
                </div>
                <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <GraduationCap className="h-4 w-4" />
                  {candidate.program}
                  {candidate.course === null
                    ? ""
                    : ` · ${candidate.course} ${ru.common.courseSuffix}`}
                </p>
              </div>
              <MatchRing score={candidate.score} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {candidate.skills.slice(0, 5).map((skill) => (
                <Badge variant="outline" key={skill}>
                  {skill}
                </Badge>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm">
                <span className="font-semibold">
                  GPA{" "}
                  {candidate.gpa?.toFixed(2) ?? ru.common.hidden.toLowerCase()}
                </span>
                {candidate.languages.map((language) => (
                  <span className="text-muted-foreground" key={language}>
                    {language}
                  </span>
                ))}
              </div>
              <Button asChild variant="outline">
                <Link href={`/employer/candidates/${candidate.id}`}>
                  <Eye className="h-4 w-4" />
                  {ru.employer.openProfile}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
