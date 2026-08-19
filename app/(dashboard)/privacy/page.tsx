import { PrivacyCenter } from "@/components/privacy/privacy-center";
import { getPrivacyDashboard } from "@/lib/repositories/privacy-repository";
import { requireUser } from "@/lib/session";

interface PrivacyPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PrivacyPage({
  searchParams,
}: PrivacyPageProps): Promise<React.ReactElement> {
  const user = await requireUser();
  const [data, query] = await Promise.all([
    getPrivacyDashboard(user),
    searchParams,
  ]);
  const sort = typeof query.sort === "string" ? query.sort : undefined;
  const direction = query.direction === "desc" ? "desc" : "asc";
  return <PrivacyCenter data={data} sort={sort} direction={direction} />;
}
