import type {
  LanguageInput,
  MatchResult,
  StudentMatchInput,
  VacancyMatchInput,
} from "@/lib/matching/types";

const languageRanks: Readonly<Record<string, number>> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

function safeShare(numerator: number, denominator: number): number {
  return denominator === 0 ? 1 : numerator / denominator;
}

function calculateGpa(studentGpa: number, minGpa: number | null): number {
  if (minGpa === null || studentGpa >= minGpa) {
    return 1;
  }
  return Math.max(0, 1 - (minGpa - studentGpa));
}

function calculateProgramAndCourse(
  student: StudentMatchInput,
  vacancy: VacancyMatchInput,
): number {
  const hasProgramTargets = vacancy.targetProgramIds.length > 0;
  const hasCourseTargets = vacancy.targetCourses.length > 0;
  if (!hasProgramTargets && !hasCourseTargets) {
    return 1;
  }

  const programMatches =
    hasProgramTargets && vacancy.targetProgramIds.includes(student.programId);
  const courseMatches =
    hasCourseTargets && vacancy.targetCourses.includes(student.course);

  if (hasProgramTargets && hasCourseTargets) {
    if (programMatches && courseMatches) {
      return 1;
    }
    return programMatches || courseMatches ? 0.5 : 0;
  }

  return programMatches || courseMatches ? 0.5 : 0;
}

function languageMeetsRequirement(
  studentLanguages: readonly LanguageInput[],
  required: LanguageInput,
): boolean {
  const studentLanguage = studentLanguages.find(
    (language) =>
      language.language.toLowerCase() === required.language.toLowerCase(),
  );
  if (!studentLanguage) {
    return false;
  }

  const studentRank = languageRanks[studentLanguage.level] ?? 0;
  const requiredRank =
    languageRanks[required.level] ?? Number.POSITIVE_INFINITY;
  return studentRank >= requiredRank;
}

function calculateExperience(
  student: StudentMatchInput,
  vacancySkillIds: ReadonlySet<string>,
): number {
  const experiences = [
    ...student.projects,
    ...student.internships.filter((internship) => internship.completed),
  ];
  let maximumIntersection = 0;
  for (const experience of experiences) {
    const intersection = new Set(
      experience.skillIds.filter((skillId) => vacancySkillIds.has(skillId)),
    ).size;
    maximumIntersection = Math.max(maximumIntersection, intersection);
  }

  if (maximumIntersection >= 2) {
    return 1;
  }
  if (maximumIntersection === 1) {
    return 0.5;
  }
  return 0;
}

export function calculateMatchScore(
  student: StudentMatchInput,
  vacancy: VacancyMatchInput,
): MatchResult {
  const studentLevels = new Map(
    student.skills.map((skill) => [skill.skillId, skill.level]),
  );
  const requiredSkills = vacancy.skills.filter((skill) => skill.isRequired);
  const desiredSkills = vacancy.skills.filter((skill) => !skill.isRequired);

  const requiredWeights: number[] = requiredSkills.map((skill): number => {
    const studentLevel = studentLevels.get(skill.skillId) ?? 0;
    if (studentLevel >= skill.minLevel) {
      return 1;
    }
    if (studentLevel === skill.minLevel - 1) {
      return 0.5;
    }
    return 0;
  });

  const matchedRequired = requiredSkills
    .filter(
      (skill) => (studentLevels.get(skill.skillId) ?? 0) >= skill.minLevel,
    )
    .map((skill) => skill.name);
  const missingRequired = requiredSkills
    .filter((skill) => (studentLevels.get(skill.skillId) ?? 0) < skill.minLevel)
    .map((skill) => ({
      skill: skill.name,
      requiredLevel: skill.minLevel,
      studentLevel: studentLevels.get(skill.skillId) ?? 0,
    }));

  const desiredCovered = desiredSkills.filter((skill) =>
    studentLevels.has(skill.skillId),
  ).length;
  const languagesCovered = vacancy.languages.filter((language) =>
    languageMeetsRequirement(student.languages, language),
  ).length;

  const breakdown = {
    R: safeShare(
      requiredWeights.reduce((sum, weight) => sum + weight, 0),
      requiredSkills.length,
    ),
    D: safeShare(desiredCovered, desiredSkills.length),
    G: calculateGpa(student.gpa, vacancy.minGpa),
    L: safeShare(languagesCovered, vacancy.languages.length),
    P: calculateProgramAndCourse(student, vacancy),
    E: calculateExperience(
      student,
      new Set(vacancy.skills.map((skill) => skill.skillId)),
    ),
  };

  const score = Math.round(
    100 *
      (0.45 * breakdown.R +
        0.15 * breakdown.D +
        0.15 * breakdown.G +
        0.1 * breakdown.L +
        0.1 * breakdown.P +
        0.05 * breakdown.E),
  );

  return {
    score,
    breakdown,
    matchedRequired,
    missingRequired,
    hint:
      missingRequired.length === 0
        ? "Все обязательные навыки подтверждены"
        : `Не хватает обязательных навыков: ${missingRequired.length}`,
  };
}
