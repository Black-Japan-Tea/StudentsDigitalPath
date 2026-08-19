import type {
  AchievementType,
  InternshipStatus,
  PrivacyMode,
  StudentSkillOrigin,
  StudentWorkType,
} from "@prisma/client";

export const profileSectionKeys = [
  "identity",
  "contacts",
  "program",
  "disciplines",
  "gpa",
  "skills",
  "projects",
  "works",
  "experience",
  "achievements",
] as const;

export type ProfileSectionKey = (typeof profileSectionKeys)[number];
export type PrivacyAudience = "staff" | "partners" | "public";

export interface AudienceVisibility {
  staff: boolean;
  partners: boolean;
  public: boolean;
}

export type PrivacySections = Record<ProfileSectionKey, AudienceVisibility>;

export interface StudentProfileData {
  id: string;
  sequenceNumber: number;
  firstName: string;
  lastName: string;
  middleName: string | null;
  photoUrl: string | null;
  groupCode: string;
  phone: string | null;
  personalEmail: string | null;
  program: { code: string; title: string; level: string };
  course: number;
  gpa: number;
  disciplines: readonly { id: string; title: string; grade: string }[];
  skills: readonly {
    name: string;
    level: number;
    verified: boolean;
    origin: StudentSkillOrigin;
  }[];
  projects: readonly {
    id: string;
    title: string;
    description: string;
    role: string;
  }[];
  works: readonly {
    title: string;
    type: StudentWorkType;
    grade: string | null;
  }[];
  experience: readonly {
    title: string;
    employer: string;
    status: InternshipStatus;
  }[];
  achievements: readonly {
    id: string;
    title: string;
    type: AchievementType;
    date: string;
  }[];
  languages: readonly { language: string; level: string; verified: boolean }[];
}

export interface VisibleStudentProfile {
  id: string;
  displayName: string | null;
  photoUrl: string | null;
  groupCode: string;
  contacts: { phone: string | null; email: string | null } | null;
  program: StudentProfileData["program"] | null;
  course: number | null;
  gpa: number | null;
  disciplines: StudentProfileData["disciplines"] | null;
  skills: StudentProfileData["skills"] | null;
  projects: StudentProfileData["projects"] | null;
  works: StudentProfileData["works"] | null;
  experience: StudentProfileData["experience"] | null;
  achievements: StudentProfileData["achievements"] | null;
  languages: StudentProfileData["languages"] | null;
  hiddenSections: ProfileSectionKey[];
}

export interface PrivacyState {
  mode: PrivacyMode;
  sections: PrivacySections;
}
