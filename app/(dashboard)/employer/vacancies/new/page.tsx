import { VacancyPublicationForm } from "@/components/employer/vacancy-publication-form";
import { vacancyFormOptions } from "@/lib/repositories/employer-vacancy-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";

export default async function NewVacancyPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const options = await vacancyFormOptions(user);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.employer.vacancyWizardTitle}</h1>
        <p className="page-subtitle">{ru.employer.vacancyWizardSubtitle}</p>
      </div>
      <VacancyPublicationForm options={options} />
    </div>
  );
}
