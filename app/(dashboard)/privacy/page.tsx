import { PrivacyCenter } from "@/components/privacy/privacy-center";
import { getPrivacyDashboard } from "@/lib/repositories/privacy-repository";
import { requireUser } from "@/lib/session";

export default async function PrivacyPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const data = await getPrivacyDashboard(user);
  return <PrivacyCenter data={data} />;
}
