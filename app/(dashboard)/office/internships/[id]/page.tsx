import { InternshipCase } from "@/components/internships/internship-case";
import { getInternshipDetails } from "@/lib/repositories/internship-query-repository";
import { requireUser } from "@/lib/session";
interface Props {
  params: Promise<{ id: string }>;
}
export default async function OfficeInternshipPage({
  params,
}: Props): Promise<React.ReactElement> {
  const { id } = await params;
  const user = await requireUser();
  const internship = await getInternshipDetails(user, id);
  return (
    <div className="page-shell">
      <InternshipCase internship={internship} role={user.role} />
    </div>
  );
}
