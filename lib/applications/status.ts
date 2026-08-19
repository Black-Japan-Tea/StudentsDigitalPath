import { ApplicationStatus } from "@prisma/client";

const targetsByStatus: Readonly<
  Record<ApplicationStatus, readonly ApplicationStatus[]>
> = {
  [ApplicationStatus.NEW]: [
    ApplicationStatus.VIEWED,
    ApplicationStatus.REJECTED,
  ],
  [ApplicationStatus.VIEWED]: [
    ApplicationStatus.INVITED,
    ApplicationStatus.REJECTED,
  ],
  [ApplicationStatus.INVITED]: [
    ApplicationStatus.ACCEPTED,
    ApplicationStatus.REJECTED,
  ],
  [ApplicationStatus.REJECTED]: [ApplicationStatus.NEW],
  [ApplicationStatus.ACCEPTED]: [],
};

export function applicationStatusTargets(
  status: ApplicationStatus,
): readonly ApplicationStatus[] {
  return targetsByStatus[status];
}

export function canMoveApplication(
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  return applicationStatusTargets(from).includes(to);
}
