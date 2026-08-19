import { PrivacyMode } from "@prisma/client";
import type {
  PrivacyAudience,
  PrivacySections,
  PrivacyState,
  ProfileSectionKey,
  StudentProfileData,
  VisibleStudentProfile,
} from "@/lib/privacy/types";
import { profileSectionKeys } from "@/lib/privacy/types";

export const defaultPrivacySections: PrivacySections = {
  identity: { staff: true, partners: true, public: false },
  contacts: { staff: true, partners: false, public: false },
  program: { staff: true, partners: true, public: true },
  disciplines: { staff: true, partners: false, public: false },
  gpa: { staff: true, partners: true, public: false },
  skills: { staff: true, partners: true, public: true },
  projects: { staff: true, partners: true, public: true },
  works: { staff: true, partners: true, public: false },
  experience: { staff: true, partners: true, public: true },
  achievements: { staff: true, partners: true, public: true },
};

export function privacySectionsFromUnknown(value: unknown): PrivacySections {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return structuredClone(defaultPrivacySections);
  }

  const input = value as Record<string, unknown>;
  const result = structuredClone(defaultPrivacySections);
  for (const key of profileSectionKeys) {
    const section = input[key];
    if (!section || typeof section !== "object" || Array.isArray(section)) {
      continue;
    }
    const audience = section as Record<string, unknown>;
    for (const target of ["staff", "partners", "public"] as const) {
      if (typeof audience[target] === "boolean") {
        result[key][target] = audience[target];
      }
    }
  }
  return result;
}

function cloneSections(sections: PrivacySections): PrivacySections {
  return Object.fromEntries(
    profileSectionKeys.map((key) => [key, { ...sections[key] }]),
  ) as PrivacySections;
}

export function privacyPreset(mode: PrivacyMode): PrivacySections {
  const sections = cloneSections(defaultPrivacySections);
  if (mode === PrivacyMode.PRIVATE) {
    for (const key of profileSectionKeys) {
      sections[key].partners = false;
      sections[key].public = false;
    }
  }
  if (mode === PrivacyMode.ANONYMOUS) {
    sections.identity.partners = false;
    sections.contacts.partners = false;
    for (const key of profileSectionKeys) {
      sections[key].public = false;
    }
  }
  return sections;
}

export function sectionIsVisible(
  state: PrivacyState,
  section: ProfileSectionKey,
  audience: PrivacyAudience,
  contactsUnlocked = false,
): boolean {
  if (audience === "partners" && state.mode === PrivacyMode.PRIVATE) {
    return false;
  }
  if (
    audience === "partners" &&
    state.mode === PrivacyMode.ANONYMOUS &&
    !contactsUnlocked &&
    (section === "identity" || section === "contacts")
  ) {
    return false;
  }
  if (
    audience === "public" &&
    state.mode !== PrivacyMode.PUBLIC &&
    state.mode !== PrivacyMode.CUSTOM
  ) {
    return false;
  }
  if (
    audience === "partners" &&
    contactsUnlocked &&
    (section === "identity" || section === "contacts")
  ) {
    return true;
  }
  return state.sections[section][audience];
}

export function filterStudentProfile(
  profile: StudentProfileData,
  state: PrivacyState,
  audience: PrivacyAudience,
  contactsUnlocked = false,
): VisibleStudentProfile | null {
  if (audience === "partners" && state.mode === PrivacyMode.PRIVATE) {
    return null;
  }

  const visible = (section: ProfileSectionKey): boolean =>
    sectionIsVisible(state, section, audience, contactsUnlocked);
  const identityVisible = visible("identity");
  const hiddenSections = profileSectionKeys.filter(
    (section) => !visible(section),
  );

  return {
    id: profile.id,
    displayName: identityVisible
      ? [profile.lastName, profile.firstName, profile.middleName]
          .filter(Boolean)
          .join(" ")
      : audience === "partners"
        ? `Студент ${profile.groupCode}-${profile.sequenceNumber}`
        : null,
    photoUrl: identityVisible ? profile.photoUrl : null,
    groupCode: profile.groupCode,
    contacts: visible("contacts")
      ? { phone: profile.phone, email: profile.personalEmail }
      : null,
    program: visible("program") ? profile.program : null,
    course: visible("program") ? profile.course : null,
    gpa: visible("gpa") ? profile.gpa : null,
    disciplines: visible("disciplines") ? profile.disciplines : null,
    skills: visible("skills") ? profile.skills : null,
    projects: visible("projects") ? profile.projects : null,
    works: visible("works") ? profile.works : null,
    experience: visible("experience") ? profile.experience : null,
    achievements: visible("achievements") ? profile.achievements : null,
    languages: visible("skills") ? profile.languages : null,
    hiddenSections,
  };
}
