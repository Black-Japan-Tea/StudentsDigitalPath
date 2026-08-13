export interface StudentSkillInput {
  skillId: string;
  name: string;
  level: number;
}

export interface VacancySkillInput {
  skillId: string;
  name: string;
  minLevel: number;
  isRequired: boolean;
}

export interface LanguageInput {
  language: string;
  level: string;
}

export interface RelevantExperienceInput {
  skillIds: readonly string[];
  completed: boolean;
}

export interface StudentMatchInput {
  gpa: number;
  programId: string;
  course: number;
  skills: readonly StudentSkillInput[];
  languages: readonly LanguageInput[];
  projects: readonly RelevantExperienceInput[];
  internships: readonly RelevantExperienceInput[];
}

export interface VacancyMatchInput {
  minGpa: number | null;
  targetProgramIds: readonly string[];
  targetCourses: readonly number[];
  skills: readonly VacancySkillInput[];
  languages: readonly LanguageInput[];
}

export interface MissingRequiredSkill {
  skill: string;
  requiredLevel: number;
  studentLevel: number;
}

export interface MatchBreakdown {
  R: number;
  D: number;
  G: number;
  L: number;
  P: number;
  E: number;
}

export interface MatchResult {
  score: number;
  breakdown: MatchBreakdown;
  matchedRequired: string[];
  missingRequired: MissingRequiredSkill[];
  hint: string;
}
