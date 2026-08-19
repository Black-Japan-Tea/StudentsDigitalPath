import { ApplicationKanban } from "@/components/employer/application-kanban";
import { listEmployerApplications } from "@/lib/repositories/employer-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";

export default async function EmployerApplicationsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const applications = await listEmployerApplications(user);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.employer.candidateApplications}</h1>
        <p className="page-subtitle">
          {ru.employer.candidateApplicationsSubtitle}
        </p>
      </div>
      <ApplicationKanban applications={applications} />
    </div>
  );
}
