import type { NotificationType } from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

export interface UserNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export async function listUserNotifications(
  user: AuthzUser,
  limit = 8,
): Promise<UserNotification[]> {
  assertCan(user, Action.READ_OWN_NOTIFICATIONS, {
    type: ResourceType.NOTIFICATION,
    ownerUserId: user.id,
  });
  return prisma.notification.findMany({
    where: { userId: user.id, deletedAt: null },
    select: {
      id: true,
      type: true,
      title: true,
      body: true,
      linkUrl: true,
      readAt: true,
      createdAt: true,
    },
    orderBy: [{ readAt: "asc" }, { createdAt: "desc" }],
    take: Math.min(Math.max(limit, 1), 20),
  });
}
