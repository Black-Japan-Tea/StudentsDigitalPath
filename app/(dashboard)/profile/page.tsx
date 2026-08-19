import {
  EmployerPreviewPage,
  OwnProfile,
} from "@/components/profile/profile-view";
import { getOwnProfile } from "@/lib/repositories/profile-repository";
import { getPrivacyDashboard } from "@/lib/repositories/privacy-repository";
import { requireUser } from "@/lib/session";

interface ProfilePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ProfilePage({
  searchParams,
}: ProfilePageProps): Promise<React.ReactElement> {
  const user = await requireUser();
  const query = await searchParams;
  if (query.preview === "partners") {
    const privacy = await getPrivacyDashboard(user);
    return <EmployerPreviewPage profile={privacy.employerPreview} />;
  }
  const { profile, completion } = await getOwnProfile(user);
  return <OwnProfile profile={profile} completion={completion} />;
}
