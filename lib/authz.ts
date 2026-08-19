import { Role } from "@prisma/client";

export enum Action {
  READ_ANALYTICS = "READ_ANALYTICS",
  READ_OWN_PROFILE = "READ_OWN_PROFILE",
  UPDATE_OWN_PROFILE = "UPDATE_OWN_PROFILE",
  READ_STUDENT_PROFILE = "READ_STUDENT_PROFILE",
  MANAGE_PRIVACY = "MANAGE_PRIVACY",
  MANAGE_RESUME = "MANAGE_RESUME",
  READ_VACANCY = "READ_VACANCY",
  MANAGE_OWN_APPLICATION = "MANAGE_OWN_APPLICATION",
  MANAGE_OWN_VACANCY = "MANAGE_OWN_VACANCY",
  SEARCH_CANDIDATES = "SEARCH_CANDIDATES",
  MANAGE_INVITATION = "MANAGE_INVITATION",
  READ_INTERNSHIP = "READ_INTERNSHIP",
  TRANSITION_INTERNSHIP = "TRANSITION_INTERNSHIP",
  MANAGE_EMPLOYERS = "MANAGE_EMPLOYERS",
  MANAGE_VACANCY_MODERATION = "MANAGE_VACANCY_MODERATION",
  MANAGE_SKILLS = "MANAGE_SKILLS",
  MANAGE_NORMS = "MANAGE_NORMS",
  RUN_INTEGRATION = "RUN_INTEGRATION",
  INTERNAL_MAINTENANCE = "INTERNAL_MAINTENANCE",
  MANAGE_USERS = "MANAGE_USERS",
  READ_PUBLIC_PROFILE = "READ_PUBLIC_PROFILE",
  READ_OWN_NOTIFICATIONS = "READ_OWN_NOTIFICATIONS",
}

export enum ResourceType {
  ANALYTICS = "ANALYTICS",
  PROFILE = "PROFILE",
  PRIVACY = "PRIVACY",
  RESUME = "RESUME",
  VACANCY = "VACANCY",
  APPLICATION = "APPLICATION",
  INVITATION = "INVITATION",
  INTERNSHIP = "INTERNSHIP",
  EMPLOYER = "EMPLOYER",
  SKILL = "SKILL",
  LABOR_NORM = "LABOR_NORM",
  INTEGRATION = "INTEGRATION",
  SYSTEM = "SYSTEM",
  USER = "USER",
  NOTIFICATION = "NOTIFICATION",
}

export enum PublicActorRole {
  PUBLIC_LINK = "PUBLIC_LINK",
}

export interface AuthzUser {
  id: string;
  role: Role;
  studentId?: string | null;
  employerId?: string | null;
  facultyId?: string | null;
}

export interface PublicAuthzUser {
  id: PublicActorRole.PUBLIC_LINK;
  role: PublicActorRole.PUBLIC_LINK;
}

export type AuthorizationSubject = AuthzUser | PublicAuthzUser;

export interface ResourceContext {
  type: ResourceType;
  ownerUserId?: string | null;
  studentId?: string | null;
  employerId?: string | null;
  facultyId?: string | null;
}

export class AuthorizationError extends Error {
  public readonly statusCode = 403;

  public constructor(message = "Недостаточно прав для выполнения действия") {
    super(message);
    this.name = "AuthorizationError";
  }
}

const roleActions: Readonly<Record<Role, ReadonlySet<Action>>> = {
  [Role.STUDENT]: new Set([
    Action.READ_OWN_PROFILE,
    Action.UPDATE_OWN_PROFILE,
    Action.MANAGE_PRIVACY,
    Action.MANAGE_RESUME,
    Action.READ_VACANCY,
    Action.MANAGE_OWN_APPLICATION,
    Action.MANAGE_INVITATION,
    Action.READ_INTERNSHIP,
    Action.TRANSITION_INTERNSHIP,
    Action.READ_OWN_NOTIFICATIONS,
  ]),
  [Role.EMPLOYER]: new Set([
    Action.READ_STUDENT_PROFILE,
    Action.READ_VACANCY,
    Action.MANAGE_OWN_VACANCY,
    Action.SEARCH_CANDIDATES,
    Action.MANAGE_INVITATION,
    Action.READ_INTERNSHIP,
    Action.TRANSITION_INTERNSHIP,
    Action.READ_OWN_NOTIFICATIONS,
  ]),
  [Role.DEPT]: new Set([
    Action.READ_STUDENT_PROFILE,
    Action.READ_VACANCY,
    Action.READ_INTERNSHIP,
    Action.TRANSITION_INTERNSHIP,
    Action.READ_OWN_NOTIFICATIONS,
  ]),
  [Role.CAREER]: new Set([
    Action.READ_ANALYTICS,
    Action.READ_STUDENT_PROFILE,
    Action.READ_VACANCY,
    Action.READ_INTERNSHIP,
    Action.TRANSITION_INTERNSHIP,
    Action.MANAGE_EMPLOYERS,
    Action.MANAGE_VACANCY_MODERATION,
    Action.MANAGE_SKILLS,
    Action.MANAGE_NORMS,
    Action.RUN_INTEGRATION,
    Action.READ_OWN_NOTIFICATIONS,
  ]),
  [Role.MANAGEMENT]: new Set([
    Action.READ_ANALYTICS,
    Action.READ_OWN_NOTIFICATIONS,
  ]),
  [Role.ADMIN]: new Set(Object.values(Action)),
};

const ownershipActions = new Set<Action>([
  Action.READ_OWN_PROFILE,
  Action.UPDATE_OWN_PROFILE,
  Action.MANAGE_PRIVACY,
  Action.MANAGE_RESUME,
  Action.MANAGE_OWN_APPLICATION,
  Action.MANAGE_OWN_VACANCY,
  Action.READ_OWN_NOTIFICATIONS,
]);

function ownsResource(user: AuthzUser, resource: ResourceContext): boolean {
  if (resource.ownerUserId) {
    return resource.ownerUserId === user.id;
  }

  if (resource.studentId && user.studentId) {
    return resource.studentId === user.studentId;
  }

  if (resource.employerId && user.employerId) {
    return resource.employerId === user.employerId;
  }

  return false;
}

function isFacultyScoped(user: AuthzUser, resource: ResourceContext): boolean {
  if (user.role !== Role.DEPT || !resource.facultyId) {
    return true;
  }

  return user.facultyId === resource.facultyId;
}

function isInternshipPartyScoped(
  user: AuthzUser,
  action: Action,
  resource: ResourceContext,
): boolean {
  const isInternshipAction =
    resource.type === ResourceType.INTERNSHIP &&
    (action === Action.READ_INTERNSHIP ||
      action === Action.TRANSITION_INTERNSHIP);
  if (!isInternshipAction) {
    return true;
  }

  if (user.role === Role.STUDENT && resource.studentId !== undefined) {
    return Boolean(user.studentId && user.studentId === resource.studentId);
  }

  if (user.role === Role.EMPLOYER && resource.employerId !== undefined) {
    return Boolean(user.employerId && user.employerId === resource.employerId);
  }

  return true;
}

export function can(
  user: AuthorizationSubject,
  action: Action,
  resource: ResourceContext,
): boolean {
  if (user.role === PublicActorRole.PUBLIC_LINK) {
    return (
      action === Action.READ_PUBLIC_PROFILE &&
      resource.type === ResourceType.PROFILE
    );
  }

  if (!roleActions[user.role].has(action)) {
    return false;
  }

  if (user.role === Role.ADMIN) {
    return true;
  }

  if (ownershipActions.has(action) && !ownsResource(user, resource)) {
    return false;
  }

  if (!isInternshipPartyScoped(user, action, resource)) {
    return false;
  }

  return isFacultyScoped(user, resource);
}

export function assertCan(
  user: AuthorizationSubject,
  action: Action,
  resource: ResourceContext,
): void {
  if (!can(user, action, resource)) {
    throw new AuthorizationError();
  }
}
