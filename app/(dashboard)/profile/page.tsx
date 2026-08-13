import { OwnProfile } from "@/components/profile/profile-view";
import { getOwnProfile } from "@/lib/repositories/profile-repository";
import { requireUser } from "@/lib/session";

export default async function ProfilePage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const { profile, completion } = await getOwnProfile(user);
  return <OwnProfile profile={profile} completion={completion} />;
}
