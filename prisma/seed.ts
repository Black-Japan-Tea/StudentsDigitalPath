import bcrypt from "bcryptjs";
import { studentNameForOrdinal } from "@/lib/seed/student-name";
import { skillLevelLabel } from "@/lib/profile/skill-level";
import {
  AchievementType,
  ApplicationStatus,
  ConsentType,
  EmployerStatus,
  EmploymentType,
  GradeType,
  IntegrationSource,
  IntegrationStatus,
  InternshipDocumentStatus,
  InternshipDocumentType,
  InternshipStatus,
  InvitationStatus,
  LanguageLevel,
  NotificationType,
  Prisma,
  PrismaClient,
  PrivacyMode,
  ProfileAccessContext,
  ProgramLevel,
  ResumeLocale,
  ResumeTemplate,
  Role,
  SkillCategory,
  StudentDataSource,
  SkillCandidateSourceType,
  StudentSkillOrigin,
  StudentWorkType,
  StudyForm,
  VacancySource,
  VacancyStatus,
  VacancyType,
  WorkFormat,
} from "@prisma/client";

const prisma = new PrismaClient();
const RANDOM_SEED = 20260812;
const DEMO_PASSWORD = "Demo2026!";

type SeedStudent = Prisma.StudentGetPayload<{
  include: { program: true; resumes: true; skills: true };
}>;

class SeededRandom {
  private state: number;

  public constructor(seed: number) {
    this.state = seed >>> 0;
  }

  public next(): number {
    this.state += 0x6d2b79f5;
    let value = this.state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  }

  public int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  public pick<T>(items: readonly T[]): T {
    const item = items[this.int(0, items.length - 1)];
    if (item === undefined) {
      throw new Error("Нельзя выбрать значение из пустого массива");
    }
    return item;
  }

  public sample<T>(items: readonly T[], count: number): T[] {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swapIndex = this.int(0, index);
      const current = copy[index];
      const replacement = copy[swapIndex];
      if (current === undefined || replacement === undefined) {
        throw new Error("Ошибка детерминированного перемешивания");
      }
      copy[index] = replacement;
      copy[swapIndex] = current;
    }
    return copy.slice(0, count);
  }

  public normal(mean: number, deviation: number): number {
    const first = Math.max(this.next(), Number.EPSILON);
    const second = Math.max(this.next(), Number.EPSILON);
    const standard =
      Math.sqrt(-2 * Math.log(first)) * Math.cos(2 * Math.PI * second);
    return mean + standard * deviation;
  }
}

const coreSkillNames = [
  "SQL",
  "Внешнеэкономическая деятельность",
  "Финансовое моделирование",
  "Таможенное декларирование",
  "Международное торговое право",
  "Анализ данных",
  "Microsoft Excel",
  "Power BI",
  "Python",
  "Деловой английский",
  "Переговоры",
  "Подготовка контрактов",
  "Комплаенс",
  "Управление проектами",
  "Макроэкономический анализ",
  "Корпоративные финансы",
  "Международная логистика",
  "Налоговое право",
  "Юридическое письмо",
  "Исследование рынка",
  "Презентация результатов",
  "Командная работа",
  "Критическое мышление",
  "Деловая коммуникация",
  "Управление рисками",
  "МСФО",
  "Государственные закупки",
  "Валютное регулирование",
  "Экспортный контроль",
  "Эконометрика",
] as const;

const skillPrefixes = [
  "Анализ",
  "Управление",
  "Оценка",
  "Сопровождение",
  "Регулирование",
  "Исследование",
  "Моделирование",
  "Документирование",
] as const;

const skillDomains = [
  "экспортных операций",
  "международных проектов",
  "финансовых потоков",
  "договорных рисков",
  "таможенных процедур",
  "цифровых продуктов",
  "цепочек поставок",
  "инвестиционных решений",
  "правовых позиций",
  "рыночных данных",
  "деловых процессов",
  "корпоративной отчётности",
  "регуляторных требований",
  "клиентского опыта",
  "закупочных процедур",
  "внешнеторговых контрактов",
  "проектной документации",
  "экономических показателей",
  "международных расчётов",
  "операционной эффективности",
  "устойчивого развития",
  "конкурентной среды",
] as const;

const privacySections = {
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
} satisfies Record<string, Record<string, boolean>>;

const facultyInputs = [
  { code: "ECON", name: "Экономический факультет" },
  { code: "LAW", name: "Юридический факультет" },
] as const;

const programInputs = [
  {
    code: "38.03.01",
    title: "Экономика",
    facultyCode: "ECON",
    level: ProgramLevel.BACHELOR,
  },
  {
    code: "38.03.02",
    title: "Менеджмент",
    facultyCode: "ECON",
    level: ProgramLevel.BACHELOR,
  },
  {
    code: "38.04.01",
    title: "Международная экономика",
    facultyCode: "ECON",
    level: ProgramLevel.MASTER,
  },
  {
    code: "40.03.01",
    title: "Юриспруденция",
    facultyCode: "LAW",
    level: ProgramLevel.BACHELOR,
  },
  {
    code: "40.03.02",
    title: "Международное право",
    facultyCode: "LAW",
    level: ProgramLevel.BACHELOR,
  },
  {
    code: "40.04.01",
    title: "Правовое сопровождение ВЭД",
    facultyCode: "LAW",
    level: ProgramLevel.MASTER,
  },
] as const;

const employerInputs = [
  {
    inn: "7709506273",
    name: "Российский экспортный центр",
    industry: "Поддержка экспорта",
    website: "https://www.exportcenter.ru",
    description: "Институт развития несырьевого экспорта.",
  },
  {
    inn: "7750004150",
    name: "ВЭБ.РФ",
    industry: "Финансы и развитие",
    website: "https://вэб.рф",
    description: "Государственная корпорация развития.",
  },
  {
    inn: "7704737460",
    name: "Ростех Интернешнл",
    industry: "Международные проекты",
    website: "https://rostec.ru",
    description: "Координация международных проектов и экспортных контрактов.",
  },
  {
    inn: "7701001001",
    name: "Северный Вектор",
    industry: "Консалтинг",
    website: "https://example.org/vector",
    description: "Синтетический партнёр: аналитический консалтинг.",
  },
  {
    inn: "7701001002",
    name: "ПравоЭкспорт",
    industry: "Юридические услуги",
    website: "https://example.org/law-export",
    description: "Синтетический партнёр: сопровождение внешнеторговых сделок.",
  },
  {
    inn: "7701001003",
    name: "Глобал Логистика Лаб",
    industry: "Логистика",
    website: "https://example.org/logistics",
    description: "Синтетический партнёр: исследования цепочек поставок.",
  },
] as const;

const vacancyTitles = [
  "Стажёр-аналитик ВЭД",
  "Младший специалист по экспортным проектам",
  "Стажёр юридического департамента",
  "Аналитик международных рынков",
  "Ассистент по таможенному сопровождению",
  "Стажёр по корпоративным финансам",
  "Младший специалист по комплаенсу",
  "Аналитик цепочек поставок",
  "Стажёр по работе с данными",
  "Помощник юриста по международному праву",
] as const;

const internshipStatuses = [
  InternshipStatus.DRAFT,
  InternshipStatus.SUBMITTED,
  InternshipStatus.DEPT_REVIEW,
  InternshipStatus.CONTRACT,
  InternshipStatus.ASSIGNMENT,
  InternshipStatus.IN_PROGRESS,
  InternshipStatus.REPORT,
  InternshipStatus.EVALUATION,
  InternshipStatus.COMPLETED,
] as const;

const applicationStatuses = [
  ApplicationStatus.NEW,
  ApplicationStatus.VIEWED,
  ApplicationStatus.INVITED,
  ApplicationStatus.ACCEPTED,
  ApplicationStatus.REJECTED,
] as const;

const DEMO_APPLICATION_COUNT = applicationStatuses.length;
const DEMO_INVITATION_COUNT = 4;
const DEMO_INTERNSHIP_COUNT = 5;

function resumeSeedId(
  ordinal: number,
  template: ResumeTemplate,
  locale: ResumeLocale,
): string {
  if (template === ResumeTemplate.GENERAL && locale === ResumeLocale.RU)
    return `resume-${ordinal}-ru`;
  if (template === ResumeTemplate.INTERNSHIP && locale === ResumeLocale.EN)
    return `resume-${ordinal}-en`;
  return `resume-${ordinal}-${template.toLowerCase()}-${locale.toLowerCase()}`;
}

function resumeSeedTitle(
  template: ResumeTemplate,
  locale: ResumeLocale,
): string {
  if (template === ResumeTemplate.GENERAL && locale === ResumeLocale.RU)
    return "Основное резюме";
  if (template === ResumeTemplate.INTERNSHIP && locale === ResumeLocale.EN)
    return "International resume";
  if (template === ResumeTemplate.GENERAL) return "General resume";
  return "Резюме для стажировки";
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function skillCategory(index: number): SkillCategory {
  const categories = [
    SkillCategory.HARD,
    SkillCategory.SOFT,
    SkillCategory.DIGITAL,
    SkillCategory.LANGUAGE,
    SkillCategory.DOMAIN,
  ] as const;
  return categories[index % categories.length] ?? SkillCategory.HARD;
}

function allSkillNames(): string[] {
  const names = new Set<string>(coreSkillNames);
  for (const prefix of skillPrefixes) {
    for (const domain of skillDomains) {
      names.add(`${prefix} ${domain}`);
      if (names.size === 200) {
        return [...names];
      }
    }
  }
  throw new Error("Не удалось сформировать 200 уникальных компетенций");
}

async function upsertFacultiesAndPrograms(): Promise<{
  faculties: Awaited<ReturnType<typeof prisma.faculty.findMany>>;
  programs: Awaited<ReturnType<typeof prisma.program.findMany>>;
}> {
  for (const faculty of facultyInputs) {
    await prisma.faculty.upsert({
      where: { code: faculty.code },
      update: { name: faculty.name, deletedAt: null },
      create: faculty,
    });
  }

  const faculties = await prisma.faculty.findMany({ orderBy: { code: "asc" } });
  const facultyByCode = new Map(
    faculties.map((faculty) => [faculty.code, faculty]),
  );

  for (const program of programInputs) {
    const faculty = facultyByCode.get(program.facultyCode);
    if (!faculty) {
      throw new Error(`Не найден факультет ${program.facultyCode}`);
    }
    await prisma.program.upsert({
      where: { code: program.code },
      update: {
        title: program.title,
        facultyId: faculty.id,
        level: program.level,
        isPilot: true,
        deletedAt: null,
      },
      create: {
        code: program.code,
        title: program.title,
        facultyId: faculty.id,
        level: program.level,
        isPilot: true,
      },
    });
  }

  return {
    faculties,
    programs: await prisma.program.findMany({ orderBy: { code: "asc" } }),
  };
}

async function upsertSkills(): Promise<
  Awaited<ReturnType<typeof prisma.skill.findMany>>
> {
  const names = allSkillNames();
  for (const [index, name] of names.entries()) {
    const aliases =
      index === 0 ? ["sql", "structured query language"] : [name.toLowerCase()];
    await prisma.skill.upsert({
      where: { name },
      update: {
        aliases,
        category: skillCategory(index),
        isActive: true,
        deletedAt: null,
      },
      create: {
        name,
        aliases,
        category: skillCategory(index),
        profstandardCode:
          index < 30 ? `PS-${String(index + 1).padStart(3, "0")}` : null,
        isActive: true,
      },
    });
  }
  return prisma.skill.findMany({ orderBy: { name: "asc" } });
}

async function upsertEmployers(): Promise<
  Awaited<ReturnType<typeof prisma.employer.findMany>>
> {
  for (const employer of employerInputs) {
    await prisma.employer.upsert({
      where: { inn: employer.inn },
      update: {
        ...employer,
        status: EmployerStatus.ACTIVE,
        isPartner: true,
        deletedAt: null,
      },
      create: {
        ...employer,
        status: EmployerStatus.ACTIVE,
        isPartner: true,
      },
    });
  }
  return prisma.employer.findMany({ orderBy: { name: "asc" } });
}

async function upsertDemoUsers(
  passwordHash: string,
  faculties: Awaited<ReturnType<typeof prisma.faculty.findMany>>,
  employers: Awaited<ReturnType<typeof prisma.employer.findMany>>,
): Promise<void> {
  const staffUsers = [
    {
      email: "dept@demo.vavt.ru",
      role: Role.DEPT,
      fullName: "Ольга Воронцова",
      position: "Координатор кафедры",
      facultyId: faculties[0]?.id,
    },
    {
      email: "career@demo.vavt.ru",
      role: Role.CAREER,
      fullName: "Екатерина Миронова",
      position: "Руководитель отдела карьеры",
      facultyId: null,
    },
    {
      email: "management@demo.vavt.ru",
      role: Role.MANAGEMENT,
      fullName: "Сергей Лавров",
      position: "Представитель руководства",
      facultyId: null,
    },
    {
      email: "admin@demo.vavt.ru",
      role: Role.ADMIN,
      fullName: "Администратор Демонстрационный",
      position: "Администратор системы",
      facultyId: null,
    },
  ] as const;

  for (const input of staffUsers) {
    const user = await prisma.user.upsert({
      where: { email: input.email },
      update: {
        passwordHash,
        role: input.role,
        isActive: true,
        deletedAt: null,
      },
      create: {
        email: input.email,
        passwordHash,
        role: input.role,
        isActive: true,
      },
    });
    await prisma.staffProfile.upsert({
      where: { userId: user.id },
      update: {
        fullName: input.fullName,
        position: input.position,
        facultyId: input.facultyId ?? null,
        deletedAt: null,
      },
      create: {
        userId: user.id,
        fullName: input.fullName,
        position: input.position,
        facultyId: input.facultyId ?? null,
      },
    });
  }

  const employer = employers.find((item) => item.inn === "7709506273");
  if (!employer) {
    throw new Error("Не найден демо-работодатель РЭЦ");
  }
  const employerUser = await prisma.user.upsert({
    where: { email: "employer@demo.vavt.ru" },
    update: {
      passwordHash,
      role: Role.EMPLOYER,
      isActive: true,
      deletedAt: null,
    },
    create: {
      email: "employer@demo.vavt.ru",
      passwordHash,
      role: Role.EMPLOYER,
      isActive: true,
    },
  });
  await prisma.employerUser.upsert({
    where: { userId: employerUser.id },
    update: {
      employerId: employer.id,
      position: "Менеджер по работе с вузами",
      isOrgAdmin: true,
      deletedAt: null,
    },
    create: {
      userId: employerUser.id,
      employerId: employer.id,
      position: "Менеджер по работе с вузами",
      isOrgAdmin: true,
    },
  });
}

async function upsertStudents(
  random: SeededRandom,
  passwordHash: string,
  programs: Awaited<ReturnType<typeof prisma.program.findMany>>,
  skills: Awaited<ReturnType<typeof prisma.skill.findMany>>,
): Promise<SeedStudent[]> {
  const now = new Date();
  const demoStudentEmail = "student@demo.vavt.ru";
  const languageLevels = [
    LanguageLevel.B1,
    LanguageLevel.B2,
    LanguageLevel.C1,
  ] as const;
  const studentPlans = Array.from({ length: 320 }, (_, index) => {
    const program = programs[index % programs.length];
    if (!program) {
      throw new Error("Не найдена образовательная программа");
    }
    const isMaster = program.level === ProgramLevel.MASTER;
    const course = isMaster ? (index % 2) + 1 : (index % 2) + 3;
    const gpa = index === 0 ? 4.7 : clamp(random.normal(4.2, 0.5), 2.5, 5);
    const studentSkills = random.sample(skills, random.int(5, 12));
    const skillLevels = studentSkills.map(() => ({
      update: random.int(1, 3),
      create: random.int(1, 3),
    }));
    const languageUpdateLevel =
      index === 0 ? LanguageLevel.C1 : random.pick(languageLevels);
    const languageCreateLevel =
      index === 0 ? LanguageLevel.C1 : random.pick(languageLevels);
    const disciplineTitles = program.code.startsWith("40")
      ? ["Международное публичное право", "Гражданское право", "Право ВТО"]
      : ["Мировая экономика", "Эконометрика", "Международная торговля"];
    const disciplineGrades = disciplineTitles.map((_, disciplineIndex) => ({
      update:
        disciplineIndex === 0 && index === 0
          ? "5"
          : String(random.int(4, 5)),
      create:
        disciplineIndex === 0 && index === 0
          ? "5"
          : String(random.int(4, 5)),
    }));

    return {
      course,
      disciplineGrades,
      disciplineTitles,
      gpa,
      isMaster,
      languageCreateLevel,
      languageUpdateLevel,
      program,
      skillLevels,
      studentSkills,
    };
  });

  const upsertStudent = async (index: number): Promise<void> => {
    const plan = studentPlans[index];
    if (!plan) {
      throw new Error(`Не найден план синтетических данных студента ${index + 1}`);
    }
    const {
      course,
      disciplineGrades,
      disciplineTitles,
      gpa,
      isMaster,
      languageCreateLevel,
      languageUpdateLevel,
      program,
      skillLevels,
      studentSkills,
    } = plan;
    const ordinal = index + 1;
    const generatedName = studentNameForOrdinal(ordinal);
    const { firstName, lastName, middleName } = generatedName;
    const email =
      index === 0
        ? demoStudentEmail
        : `student${String(ordinal).padStart(3, "0")}@demo.vavt.ru`;
    const extId1C = `VAVT-${String(ordinal).padStart(5, "0")}`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        passwordHash,
        role: Role.STUDENT,
        isActive: true,
        deletedAt: null,
      },
      create: { email, passwordHash, role: Role.STUDENT, isActive: true },
    });
    const student = await prisma.student.upsert({
      where: { extId1C },
      update: {
        userId: user.id,
        lastName,
        firstName,
        middleName,
        programId: program.id,
        course,
        groupCode: `${program.code.startsWith("40") ? "Ю" : "Э"}-${course}0${(index % 4) + 1}`,
        studyForm: StudyForm.FULL_TIME,
        admissionYear: 2026 - course + 1,
        gpa: new Prisma.Decimal(gpa.toFixed(2)),
        phone: `+7 900 ${String(100 + (index % 900)).padStart(3, "0")}-${String(10 + (index % 90)).padStart(2, "0")}-${String(10 + ((index * 7) % 90)).padStart(2, "0")}`,
        personalEmail: `portfolio${ordinal}@example.test`,
        syncedAt: now,
        deletedAt: null,
      },
      create: {
        userId: user.id,
        extId1C,
        lastName,
        firstName,
        middleName,
        programId: program.id,
        course,
        groupCode: `${program.code.startsWith("40") ? "Ю" : "Э"}-${course}0${(index % 4) + 1}`,
        studyForm: StudyForm.FULL_TIME,
        admissionYear: 2026 - course + 1,
        gpa: new Prisma.Decimal(gpa.toFixed(2)),
        phone: `+7 900 ${String(100 + (index % 900)).padStart(3, "0")}-${String(10 + (index % 90)).padStart(2, "0")}-${String(10 + ((index * 7) % 90)).padStart(2, "0")}`,
        personalEmail: `portfolio${ordinal}@example.test`,
        syncedAt: now,
      },
    });

    const languageId = `language-${ordinal}-en`;
    const projectSkills = studentSkills.slice(0, 3).map((skill) => skill.id);
    const resumeWrites = [
      ResumeTemplate.GENERAL,
      ResumeTemplate.INTERNSHIP,
    ].flatMap((template) =>
      [ResumeLocale.RU, ResumeLocale.EN].map(
        async (locale): Promise<void> => {
        const resumeId = resumeSeedId(ordinal, template, locale);
        const publicSlug =
          index === 0 &&
          template === ResumeTemplate.GENERAL &&
          locale === ResumeLocale.RU
            ? "maria-kuznetsova"
            : null;
        const contentJson = {
          fullName: `${firstName} ${lastName}`,
          headline:
            locale === ResumeLocale.RU
              ? "Начинающий специалист по ВЭД"
              : "Junior international trade specialist",
          summary:
            locale === ResumeLocale.RU
              ? "Студент ВАВТ с опытом проектной аналитики."
              : "VAVT student with project analytics experience.",
          education: `${program.code} · ${program.title}`,
          skills: studentSkills.map(
            (skill) => `${skill.name} · ${skillLevelLabel(2)}`,
          ),
          languages: [
            `Английский · ${index === 0 ? LanguageLevel.C1 : LanguageLevel.B2}`,
          ],
          projects: index < 128
            ? [{
                title: index === 0
                  ? "Экспортная стратегия для технологической компании"
                  : `Проектная работа №${ordinal}`,
                description: "Командный прикладной проект на данных синтетической компании.",
                role: index % 3 === 0 ? "Аналитик" : "Участник проектной команды",
              }]
            : [],
          achievements: index < 300
            ? [index === 0
                ? "Финалист кейс-чемпионата по ВЭД"
                : `Участник студенческой конференции №${ordinal}`]
            : [],
          experience: [],
        } satisfies Prisma.InputJsonObject;
        await prisma.resume.upsert({
          where: { id: resumeId },
          update: {
            template,
            locale,
            title: resumeSeedTitle(template, locale),
            contentJson,
            isPublic: publicSlug !== null,
            publicSlug,
            publishedAt: publicSlug ? now : null,
            deletedAt: null,
          },
          create: {
            id: resumeId,
            studentId: student.id,
            template,
            locale,
            title: resumeSeedTitle(template, locale),
            contentJson,
            version: 1,
            publicSlug,
            isPublic: publicSlug !== null,
            publishedAt: publicSlug ? now : null,
          },
        });
        await prisma.resumeVersion.upsert({
          where: { resumeId_version: { resumeId, version: 1 } },
          update: {
            contentJson,
            comment: "Сформировано из цифрового профиля",
            deletedAt: null,
          },
          create: {
            resumeId,
            version: 1,
            contentJson,
            comment: "Сформировано из цифрового профиля",
          },
        });
        },
      ),
    );

    // Дочерние записи одного студента независимы; параллельный upsert сокращает
    // холодный Docker seed, не меняя порядок генерации синтетических значений.
    await Promise.all([
      prisma.privacySettings.upsert({
        where: { studentId: student.id },
        update: {
          mode:
            index === 0
              ? PrivacyMode.PUBLIC
              : index % 17 === 0
                ? PrivacyMode.PRIVATE
                : PrivacyMode.ANONYMOUS,
          sections: privacySections,
          deletedAt: null,
        },
        create: {
          studentId: student.id,
          mode:
            index === 0
              ? PrivacyMode.PUBLIC
              : index % 17 === 0
                ? PrivacyMode.PRIVATE
                : PrivacyMode.ANONYMOUS,
          sections: privacySections,
        },
      }),
      ...Object.values(ConsentType).map((consentType) => {
        const consentId = `consent-${ordinal}-${consentType}`;
        return prisma.consent.upsert({
          where: { id: consentId },
          update: {
            acceptedAt: now,
            revokedAt: null,
            version: "1.0",
            ip: "127.0.0.1",
            deletedAt: null,
          },
          create: {
            id: consentId,
            studentId: student.id,
            type: consentType,
            version: "1.0",
            acceptedAt: now,
            ip: "127.0.0.1",
          },
        });
      }),
      ...studentSkills.map((skill, skillIndex) => {
        const levels = skillLevels[skillIndex];
        if (!levels) {
          throw new Error(`Не найдены уровни навыка студента ${ordinal}`);
        }
        return prisma.studentSkill.upsert({
          where: {
            studentId_skillId: { studentId: student.id, skillId: skill.id },
          },
          update: {
            level: levels.update,
            origin:
              skillIndex % 3 === 0
                ? StudentSkillOrigin.COURSE
                : StudentSkillOrigin.SELF,
            verifiedAt: skillIndex % 3 === 0 ? now : null,
            deletedAt: null,
          },
          create: {
            studentId: student.id,
            skillId: skill.id,
            level: levels.create,
            origin:
              skillIndex % 3 === 0
                ? StudentSkillOrigin.COURSE
                : StudentSkillOrigin.SELF,
            verifiedAt: skillIndex % 3 === 0 ? now : null,
          },
        });
      }),
      prisma.studentLanguage.upsert({
        where: { id: languageId },
        update: {
          level: languageUpdateLevel,
          isVerified: true,
          deletedAt: null,
        },
        create: {
          id: languageId,
          studentId: student.id,
          language: "Английский",
          level: languageCreateLevel,
          isVerified: true,
          source: StudentDataSource.ONE_C,
        },
      }),
      ...disciplineTitles.map((title, disciplineIndex) => {
        const grades = disciplineGrades[disciplineIndex];
        if (!grades) {
          throw new Error(`Не найдены оценки дисциплины студента ${ordinal}`);
        }
        return prisma.studentDiscipline.upsert({
          where: { id: `discipline-${ordinal}-${disciplineIndex + 1}` },
          update: {
            title,
            grade: grades.update,
            deletedAt: null,
          },
          create: {
            id: `discipline-${ordinal}-${disciplineIndex + 1}`,
            studentId: student.id,
            title,
            semester: Math.max(1, course * 2 - disciplineIndex),
            grade: grades.create,
            gradeType: GradeType.EXAM,
            credits: 4,
            source: StudentDataSource.ONE_C,
          },
        });
      }),
      prisma.studentWork.upsert({
        where: { id: `work-${ordinal}` },
        update: {
          title: `Исследование по направлению «${program.title}»`,
          deletedAt: null,
        },
        create: {
          id: `work-${ordinal}`,
          studentId: student.id,
          type: isMaster ? StudentWorkType.THESIS : StudentWorkType.COURSEWORK,
          title: `Исследование по направлению «${program.title}»`,
          supervisorName: "Научный руководитель ВАВТ",
          year: 2026,
          grade: "5",
          source: StudentDataSource.ONE_C,
        },
      }),
      ...(index < 128
        ? [
            prisma.studentProject.upsert({
              where: { id: `project-${ordinal}` },
              update: { skillIds: projectSkills, deletedAt: null },
              create: {
                id: `project-${ordinal}`,
                studentId: student.id,
                title:
                  index === 0
                    ? "Экспортная стратегия для технологической компании"
                    : `Проектная работа №${ordinal}`,
                description:
                  "Командный прикладной проект на данных синтетической компании.",
                role:
                  index % 3 === 0 ? "Аналитик" : "Участник проектной команды",
                periodFrom: new Date("2025-09-01T00:00:00+03:00"),
                periodTo: new Date("2026-02-28T00:00:00+03:00"),
                url: null,
                skillIds: projectSkills,
              },
            }),
          ]
        : []),
      ...(index < 300
        ? [
            prisma.studentAchievement.upsert({
              where: { id: `achievement-${ordinal}` },
              update: { deletedAt: null },
              create: {
                id: `achievement-${ordinal}`,
                studentId: student.id,
                title:
                  index === 0
                    ? "Финалист кейс-чемпионата по ВЭД"
                    : `Участник студенческой конференции №${ordinal}`,
                type:
                  index === 0
                    ? AchievementType.CASE_CHAMPIONSHIP
                    : AchievementType.CONFERENCE,
                date: new Date("2026-03-15T00:00:00+03:00"),
                evidenceUrl: null,
              },
            }),
          ]
        : []),
      ...resumeWrites,
    ]);
  };

  const studentSeedConcurrency = 16;
  for (let offset = 0; offset < studentPlans.length; offset += studentSeedConcurrency) {
    const batchSize = Math.min(
      studentSeedConcurrency,
      studentPlans.length - offset,
    );
    await Promise.all(
      Array.from({ length: batchSize }, (_, batchIndex) =>
        upsertStudent(offset + batchIndex),
      ),
    );
  }

  return prisma.student.findMany({
    orderBy: { extId1C: "asc" },
    include: { program: true, resumes: true, skills: true },
  });
}

async function repairStudentNames(): Promise<void> {
  const students = await prisma.student.findMany({
    where: { deletedAt: null },
    select: { id: true, extId1C: true },
  });
  for (const student of students) {
    const ordinal = Number.parseInt(student.extId1C.replace(/\D/g, ""), 10);
    if (!Number.isInteger(ordinal) || ordinal < 1) continue;
    await prisma.student.update({
      where: { id: student.id },
      data: studentNameForOrdinal(ordinal),
    });
  }
}

async function upsertVacancies(
  random: SeededRandom,
  employers: Awaited<ReturnType<typeof prisma.employer.findMany>>,
  programs: Awaited<ReturnType<typeof prisma.program.findMany>>,
  skills: Awaited<ReturnType<typeof prisma.skill.findMany>>,
): Promise<Awaited<ReturnType<typeof prisma.vacancy.findMany>>> {
  const publishedAt = new Date("2026-07-01T09:00:00+03:00");
  for (let index = 0; index < 42; index += 1) {
    const employer = employers[index % employers.length];
    if (!employer) {
      throw new Error("Не найден работодатель для вакансии");
    }
    const source =
      index < 30
        ? VacancySource.PARTNER
        : index % 2 === 0
          ? VacancySource.HH
          : VacancySource.TRUDVSEM;
    const id = `vacancy-${String(index + 1).padStart(3, "0")}`;
    const targetPrograms = random
      .sample(programs, random.int(1, 3))
      .map((program) => program.id);
    await prisma.vacancy.upsert({
      where: { id },
      update: {
        employerId: employer.id,
        status: VacancyStatus.PUBLISHED,
        publishedAt,
        deletedAt: null,
      },
      create: {
        id,
        employerId: employer.id,
        title:
          vacancyTitles[index % vacancyTitles.length] ??
          `Стажировка №${index + 1}`,
        type:
          index % 5 === 0
            ? VacancyType.PRACTICE
            : index % 3 === 0
              ? VacancyType.JOB
              : VacancyType.INTERNSHIP,
        description:
          "Участие в прикладных проектах, анализ данных и подготовка материалов для команды. Вакансия содержит только синтетические демонстрационные сведения.",
        city: index % 4 === 0 ? "Санкт-Петербург" : "Москва",
        workFormat:
          index % 3 === 0
            ? WorkFormat.REMOTE
            : index % 2 === 0
              ? WorkFormat.HYBRID
              : WorkFormat.ONSITE,
        salaryFromRub: 45_000 + (index % 5) * 10_000,
        salaryToRub: 75_000 + (index % 5) * 10_000,
        employment:
          index % 3 === 0 ? EmploymentType.FULL_TIME : EmploymentType.PART_TIME,
        minGpa: new Prisma.Decimal((3.8 + (index % 7) * 0.1).toFixed(2)),
        targetProgramIds: targetPrograms,
        targetCourses: index % 2 === 0 ? [3, 4] : [1, 2, 4],
        seats: random.int(1, 5),
        status: VacancyStatus.PUBLISHED,
        source,
        externalId:
          source === VacancySource.PARTNER
            ? null
            : `MOCK-${String(index + 1).padStart(3, "0")}`,
        externalUrl:
          source === VacancySource.PARTNER
            ? null
            : `https://example.org/vacancies/${index + 1}`,
        publishedAt,
        deadline: new Date("2026-10-01T23:59:59+03:00"),
      },
    });

    const vacancySkills = random.sample(skills, 5);
    for (const [skillIndex, skill] of vacancySkills.entries()) {
      await prisma.vacancySkill.upsert({
        where: { vacancyId_skillId: { vacancyId: id, skillId: skill.id } },
        update: {
          isRequired: skillIndex < 3,
          minLevel: skillIndex < 3 ? 2 : 1,
          deletedAt: null,
        },
        create: {
          vacancyId: id,
          skillId: skill.id,
          isRequired: skillIndex < 3,
          minLevel: skillIndex < 3 ? 2 : 1,
        },
      });
    }
    await prisma.vacancyLanguage.upsert({
      where: { id: `vacancy-language-${index + 1}` },
      update: {
        minLevel: index % 4 === 0 ? LanguageLevel.C1 : LanguageLevel.B2,
        deletedAt: null,
      },
      create: {
        id: `vacancy-language-${index + 1}`,
        vacancyId: id,
        language: "Английский",
        minLevel: index % 4 === 0 ? LanguageLevel.C1 : LanguageLevel.B2,
      },
    });
  }
  return prisma.vacancy.findMany({
    orderBy: { id: "asc" },
    include: { skills: true },
  });
}

async function upsertFunnel(
  students: SeedStudent[],
  vacancies: Awaited<ReturnType<typeof upsertVacancies>>,
): Promise<void> {
  for (let index = 0; index < 180; index += 1) {
    const student = students[index % students.length];
    const vacancy = vacancies[(index * 7) % vacancies.length];
    if (!student || !vacancy) {
      throw new Error("Не найдены данные для воронки");
    }
    await prisma.vacancyView.upsert({
      where: { id: `view-${String(index + 1).padStart(3, "0")}` },
      update: { vacancyId: vacancy.id, studentId: student.id, deletedAt: null },
      create: {
        id: `view-${String(index + 1).padStart(3, "0")}`,
        vacancyId: vacancy.id,
        studentId: student.id,
        at: new Date(2026, 5, 1 + (index % 50)),
      },
    });
  }

  for (let index = 0; index < 60; index += 1) {
    const student = students[index < DEMO_APPLICATION_COUNT ? 0 : index];
    const vacancy = vacancies[(index * 5 + 1) % vacancies.length];
    const resume = student?.resumes.find(
      (item) => item.locale === ResumeLocale.RU,
    );
    if (!student || !vacancy || !resume) {
      throw new Error("Не найдены данные для отклика");
    }
    const status = applicationStatuses[index % applicationStatuses.length];
    if (!status) {
      throw new Error("Не определён статус отклика");
    }
    await prisma.application.upsert({
      where: {
        vacancyId_studentId: { vacancyId: vacancy.id, studentId: student.id },
      },
      update: {
        resumeId: resume.id,
        status,
        statusChangedAt: new Date(),
        deletedAt: null,
      },
      create: {
        vacancyId: vacancy.id,
        studentId: student.id,
        coverLetter:
          "Хочу применить знания в прикладной задаче и пройти стажировку в вашей команде.",
        resumeId: resume.id,
        status,
        statusChangedAt: new Date(),
      },
    });
  }

  for (let index = 0; index < 24; index += 1) {
    const student = students[
      index < DEMO_INVITATION_COUNT ? 0 : index + 80
    ];
    const vacancy = vacancies[(index * 3) % vacancies.length];
    if (!student || !vacancy) {
      throw new Error("Не найдены данные для приглашения");
    }
    const status =
      index % 3 === 0 ? InvitationStatus.ACCEPTED : InvitationStatus.SENT;
    await prisma.invitation.upsert({
      where: { id: `invitation-${String(index + 1).padStart(3, "0")}` },
      update: {
        studentId: student.id,
        vacancyId: vacancy.id,
        employerId: vacancy.employerId,
        status,
        deletedAt: null,
      },
      create: {
        id: `invitation-${String(index + 1).padStart(3, "0")}`,
        employerId: vacancy.employerId,
        studentId: student.id,
        vacancyId: vacancy.id,
        message:
          "Приглашаем познакомиться с командой и обсудить задачи стажировки.",
        status,
      },
    });
  }
}

function stepIndexForStatus(status: InternshipStatus): number {
  const index = internshipStatuses.indexOf(
    status as (typeof internshipStatuses)[number],
  );
  return index < 0 ? 0 : index;
}

function internshipStatusForIndex(index: number): InternshipStatus {
  const status =
    index === 0
      ? InternshipStatus.DEPT_REVIEW
      : index <= 50
        ? internshipStatuses[4 + (index % 5)]
        : internshipStatuses[index % 4];
  if (!status) {
    throw new Error("Не определён статус стажировки");
  }
  return status;
}

async function upsertInternships(
  students: SeedStudent[],
  vacancies: Awaited<ReturnType<typeof upsertVacancies>>,
  employers: Awaited<ReturnType<typeof prisma.employer.findMany>>,
): Promise<void> {
  const now = new Date("2026-08-12T12:00:00+03:00");
  for (let index = 0; index < 55; index += 1) {
    const student = students[index < DEMO_INTERNSHIP_COUNT ? 0 : index + 10];
    const vacancy = vacancies[index % vacancies.length];
    const employer = employers[index % employers.length];
    if (!student || !vacancy || !employer) {
      throw new Error("Не найдены данные для стажировки");
    }
    const status = internshipStatusForIndex(index);
    const isOverdue = index >= 52;
    const id = `internship-${String(index + 1).padStart(3, "0")}`;
    await prisma.internship.upsert({
      where: { id },
      update: {
        studentId: student.id,
        employerId: employer.id,
        vacancyId: vacancy.id,
        positionTitle: vacancy.title,
        status,
        currentStepIndex: stepIndexForStatus(status),
        slaDueAt: isOverdue
          ? new Date("2026-07-01T18:00:00+03:00")
          : new Date("2026-09-01T18:00:00+03:00"),
        closedAt: status === InternshipStatus.COMPLETED ? now : null,
        deletedAt: null,
      },
      create: {
        id,
        studentId: student.id,
        employerId: employer.id,
        vacancyId: vacancy.id,
        positionTitle: vacancy.title,
        dateFrom: new Date("2026-06-01T00:00:00+03:00"),
        dateTo: new Date("2026-08-31T00:00:00+03:00"),
        universitySupervisorName: "Наталья Сергеевна Романова",
        employerSupervisorName: "Андрей Олегович Поляков",
        status,
        currentStepIndex: stepIndexForStatus(status),
        slaDueAt: isOverdue
          ? new Date("2026-07-01T18:00:00+03:00")
          : new Date("2026-09-01T18:00:00+03:00"),
        closedAt: status === InternshipStatus.COMPLETED ? now : null,
        createdAt: new Date(
          `2026-${String(3 + (index % 4)).padStart(2, "0")}-${String(1 + (index % 20)).padStart(2, "0")}T09:00:00+03:00`,
        ),
      },
    });
    const reachedStep = stepIndexForStatus(status);
    for (let step = 0; step <= reachedStep; step += 1) {
      const toStatus = internshipStatuses[step];
      if (!toStatus) continue;
      const previousStatus =
        step > 0 ? (internshipStatuses[step - 1] ?? null) : null;
      const at = new Date(
        Date.UTC(2026, 2 + (index % 4), 1 + (index % 20), 6, step * 5, 0),
      );
      await prisma.internshipEvent.upsert({
        where: { id: `internship-event-${index + 1}-${step}` },
        update: { fromStatus: previousStatus, toStatus, at, deletedAt: null },
        create: {
          id: `internship-event-${index + 1}-${step}`,
          internshipId: id,
          actorUserId: student.userId,
          action: step === 0 ? "CASE_CREATED" : "STATUS_TRANSITION",
          fromStatus: previousStatus,
          toStatus,
          comment: "Детерминированная история демонстрационного кейса",
          at,
        },
      });
    }

    for (const documentType of Object.values(InternshipDocumentType)) {
      const documentOrder = Object.values(InternshipDocumentType).indexOf(
        documentType,
      );
      const ready = stepIndexForStatus(status) > documentOrder;
      await prisma.internshipDocument.upsert({
        where: { internshipId_type: { internshipId: id, type: documentType } },
        update: {
          generatedFromTemplate: true,
          status: ready
            ? InternshipDocumentStatus.SIGNED
            : InternshipDocumentStatus.NOT_READY,
          filePath: ready
            ? `/storage/internships/${id}/${documentType.toLowerCase()}.pdf`
            : null,
          deletedAt: null,
        },
        create: {
          internshipId: id,
          type: documentType,
          generatedFromTemplate: true,
          status: ready
            ? InternshipDocumentStatus.SIGNED
            : InternshipDocumentStatus.NOT_READY,
          filePath: ready
            ? `/storage/internships/${id}/${documentType.toLowerCase()}.pdf`
            : null,
        },
      });
    }
  }
}

async function repairDemoInternshipHistory(): Promise<void> {
  for (let index = 0; index < 55; index += 1) {
    const id = `internship-${String(index + 1).padStart(3, "0")}`;
    const internship = await prisma.internship.findUnique({
      where: { id },
      include: { student: true },
    });
    if (!internship) continue;
    const createdAt = new Date(
      Date.UTC(2026, 2 + (index % 4), 1 + (index % 20), 6, 0, 0),
    );
    await prisma.internship.update({ where: { id }, data: { createdAt } });
    await prisma.internshipEvent.updateMany({
      where: {
        internshipId: id,
        id: `internship-event-${index + 1}`,
        deletedAt: null,
      },
      data: { deletedAt: new Date() },
    });
    const reachedStep = stepIndexForStatus(internship.status);
    for (let step = 0; step <= reachedStep; step += 1) {
      const toStatus = internshipStatuses[step];
      if (!toStatus) continue;
      const previousStatus =
        step > 0 ? (internshipStatuses[step - 1] ?? null) : null;
      const at = new Date(createdAt.getTime() + step * 5 * 60_000);
      await prisma.internshipEvent.upsert({
        where: { id: `internship-event-${index + 1}-${step}` },
        update: { fromStatus: previousStatus, toStatus, at, deletedAt: null },
        create: {
          id: `internship-event-${index + 1}-${step}`,
          internshipId: id,
          actorUserId: internship.student.userId,
          action: step === 0 ? "CASE_CREATED" : "STATUS_TRANSITION",
          fromStatus: previousStatus,
          toStatus,
          comment: "Детерминированная история демонстрационного кейса",
          at,
        },
      });
    }
  }
}

async function upsertDemoIntegrationRuns(): Promise<void> {
  const runs: Prisma.IntegrationRunUncheckedCreateInput[] = [
    {
      id: "integration-reference-1c",
      source: IntegrationSource.ONE_C,
      startedAt: new Date("2026-08-12T02:00:00+03:00"),
      finishedAt: new Date("2026-08-12T02:00:12+03:00"),
      status: IntegrationStatus.SUCCESS,
      recordsIn: 320,
      created: 0,
      updated: 0,
      skipped: 320,
      errorsJson: [],
      diffReportPath: "/storage/integrations/reference-diff.json",
    },
    {
      id: "integration-demo-1c-previous",
      source: IntegrationSource.ONE_C,
      startedAt: new Date("2026-08-10T02:00:00+03:00"),
      finishedAt: new Date("2026-08-10T02:00:18+03:00"),
      status: IntegrationStatus.SUCCESS,
      recordsIn: 320,
      created: 0,
      updated: 5,
      skipped: 315,
      errorsJson: [],
      diffReportPath: "/storage/integrations/demo-diff-2026-08-10.json",
    },
    {
      id: "integration-demo-hh",
      source: IntegrationSource.HH,
      startedAt: new Date("2026-08-11T03:00:00+03:00"),
      finishedAt: new Date("2026-08-11T03:00:08+03:00"),
      status: IntegrationStatus.SUCCESS,
      recordsIn: 40,
      created: 40,
      updated: 0,
      skipped: 0,
      errorsJson: [],
      diffReportPath: null,
    },
  ];

  for (const run of runs) {
    const { id, ...data } = run;
    if (!id) {
      throw new Error("У демонстрационного запуска интеграции отсутствует id");
    }
    await prisma.integrationRun.upsert({
      where: { id },
      update: { ...data, deletedAt: null },
      create: { id, ...data },
    });
  }
}

async function upsertLaborNormsAndIntegration(): Promise<void> {
  const normTitles = [
    "Подготовка заявления",
    "Проверка заявления кафедрой",
    "Согласование места практики",
    "Подготовка договора",
    "Согласование договора работодателем",
    "Формирование направления",
    "Назначение руководителя",
    "Проверка отчёта",
    "Сбор оценки работодателя",
    "Закрытие кейса",
    "Подготовка реестра",
    "Формирование итоговой отчётности",
  ] as const;

  for (const [index, title] of normTitles.entries()) {
    const operationCode = `OP-${String(index + 1).padStart(2, "0")}`;
    await prisma.laborNorm.upsert({
      where: { operationCode },
      update: {
        title,
        baselineMinutes: 20 + index * 5,
        measuredAt: new Date("2026-04-15T10:00:00+03:00"),
        comment:
          "Демонстрационный baseline Этапа 2; подлежит замене после фактического замера.",
        deletedAt: null,
      },
      create: {
        operationCode,
        title,
        baselineMinutes: 20 + index * 5,
        measuredAt: new Date("2026-04-15T10:00:00+03:00"),
        comment:
          "Демонстрационный baseline Этапа 2; подлежит замене после фактического замера.",
      },
    });
  }

  await upsertDemoIntegrationRuns();

  await prisma.systemSetting.upsert({
    where: { key: "staff_in_scope" },
    update: { value: "0.25", deletedAt: null },
    create: { key: "staff_in_scope", value: "0.25" },
  });

  for (const [index, rawText] of [
    "Продвинутые сводные таблицы",
    "Анализ экспортных рынков",
    "Legal English",
  ].entries()) {
    await prisma.skillCandidate.upsert({
      where: { id: `skill-candidate-${index + 1}` },
      update: { rawText, status: "NEW", mappedSkillId: null, deletedAt: null },
      create: {
        id: `skill-candidate-${index + 1}`,
        rawText,
        sourceType: SkillCandidateSourceType.VACANCY,
        sourceId: `vacancy-${String(index + 31).padStart(3, "0")}`,
      },
    });
  }
}

async function upsertDemoPresentationActivity(): Promise<void> {
  const student = await prisma.student.findUnique({
    where: { extId1C: "VAVT-00001" },
  });
  const employer = await prisma.employer.findUnique({
    where: { inn: "7709506273" },
  });
  const viewer = await prisma.user.findUnique({
    where: { email: "employer@demo.vavt.ru" },
  });
  if (!student || !employer || !viewer) {
    throw new Error("Не найдены данные для журнала доступа");
  }
  const accessEvents = [
    {
      id: "profile-access-demo",
      context: ProfileAccessContext.SEARCH,
      sections: ["identity", "program", "gpa", "skills", "projects"],
      at: new Date("2026-08-11T14:20:00+03:00"),
    },
    {
      id: "profile-access-demo-application",
      context: ProfileAccessContext.APPLICATION,
      sections: ["identity", "program", "gpa", "skills"],
      at: new Date("2026-08-10T11:40:00+03:00"),
    },
    {
      id: "profile-access-demo-invitation",
      context: ProfileAccessContext.INVITATION,
      sections: ["identity", "program", "skills", "projects"],
      at: new Date("2026-08-09T16:05:00+03:00"),
    },
  ] as const;
  for (const event of accessEvents) {
    await prisma.profileAccessLog.upsert({
      where: { id: event.id },
      update: {
        studentId: student.id,
        viewerUserId: viewer.id,
        viewerRole: Role.EMPLOYER,
        employerId: employer.id,
        sections: [...event.sections],
        context: event.context,
        at: event.at,
        deletedAt: null,
      },
      create: {
        id: event.id,
        studentId: student.id,
        viewerUserId: viewer.id,
        viewerRole: Role.EMPLOYER,
        employerId: employer.id,
        sections: [...event.sections],
        context: event.context,
        at: event.at,
      },
    });
  }

  const notifications = [
    {
      id: "notification-demo-student",
      type: NotificationType.INVITATION,
      title: "Новое приглашение",
      body: "Работодатель приглашает вас обсудить стажировку.",
      linkUrl: "/applications",
    },
    {
      id: "notification-demo-student-application",
      type: NotificationType.APPLICATION,
      title: "Статус отклика обновлён",
      body: "Работодатель просмотрел отклик на демонстрационную вакансию.",
      linkUrl: "/applications",
    },
    {
      id: "notification-demo-student-internship",
      type: NotificationType.INTERNSHIP,
      title: "Этап стажировки обновлён",
      body: "В демонстрационном кейсе появился новый этап согласования.",
      linkUrl: "/internships",
    },
  ] as const;
  for (const notification of notifications) {
    await prisma.notification.upsert({
      where: { id: notification.id },
      update: {
        type: notification.type,
        title: notification.title,
        body: notification.body,
        linkUrl: notification.linkUrl,
        readAt: null,
        deletedAt: null,
      },
      create: {
        ...notification,
        userId: student.userId,
      },
    });
  }

  const syncChanges = [
    {
      id: "student-sync-demo-gpa",
      field: "gpa",
      oldValue: "4.65",
      newValue: "4.70",
      createdAt: new Date("2026-08-12T02:00:04+03:00"),
    },
    {
      id: "student-sync-demo-course",
      field: "course",
      oldValue: "3",
      newValue: "4",
      createdAt: new Date("2026-08-12T02:00:06+03:00"),
    },
    {
      id: "student-sync-demo-group",
      field: "groupCode",
      oldValue: "Э-301",
      newValue: "Э-401",
      createdAt: new Date("2026-08-12T02:00:08+03:00"),
    },
  ] as const;
  for (const change of syncChanges) {
    await prisma.studentSyncChange.upsert({
      where: { id: change.id },
      update: {
        studentId: student.id,
        field: change.field,
        oldValue: change.oldValue,
        newValue: change.newValue,
        runId: "seed-reference-1c",
        createdAt: change.createdAt,
        deletedAt: null,
      },
      create: {
        ...change,
        studentId: student.id,
        runId: "seed-reference-1c",
      },
    });
  }
}

async function ensureDemoStudentPipelineCoverage(): Promise<void> {
  const [students, vacancies] = await Promise.all([
    prisma.student.findMany({
      where: { deletedAt: null },
      orderBy: { extId1C: "asc" },
      include: { resumes: { where: { deletedAt: null } } },
    }),
    prisma.vacancy.findMany({
      where: { deletedAt: null },
      orderBy: { id: "asc" },
    }),
  ]);
  const demoStudent = students[0];
  const demoResume = demoStudent?.resumes.find(
    (resume) =>
      resume.template === ResumeTemplate.GENERAL &&
      resume.locale === ResumeLocale.RU,
  );
  if (!demoStudent || !demoResume || vacancies.length !== 42) {
    throw new Error(
      "Не найден нормативный набор для демонстрационного контура студента",
    );
  }

  for (let index = 0; index < DEMO_APPLICATION_COUNT; index += 1) {
    const vacancy = vacancies[(index * 5 + 1) % vacancies.length];
    const legacyStudent = students[index];
    const status = applicationStatuses[index];
    if (!vacancy || !legacyStudent || !status) {
      throw new Error("Не найден исходный отклик демонстрационного набора");
    }
    const desiredApplication = await prisma.application.findUnique({
      where: {
        vacancyId_studentId: {
          vacancyId: vacancy.id,
          studentId: demoStudent.id,
        },
      },
    });
    if (desiredApplication) {
      await prisma.application.update({
        where: { id: desiredApplication.id },
        data: {
          resumeId: demoResume.id,
          status,
          statusChangedAt: new Date("2026-08-12T12:00:00+03:00"),
          deletedAt: null,
        },
      });
      continue;
    }

    const legacyApplication = await prisma.application.findUnique({
      where: {
        vacancyId_studentId: {
          vacancyId: vacancy.id,
          studentId: legacyStudent.id,
        },
      },
    });
    if (!legacyApplication) {
      throw new Error(
        `Не найден отклик №${index + 1} для переноса в демонстрационный профиль`,
      );
    }
    await prisma.application.update({
      where: { id: legacyApplication.id },
      data: {
        studentId: demoStudent.id,
        resumeId: demoResume.id,
        status,
        statusChangedAt: new Date("2026-08-12T12:00:00+03:00"),
        deletedAt: null,
      },
    });
  }

  for (let index = 0; index < DEMO_INVITATION_COUNT; index += 1) {
    const id = `invitation-${String(index + 1).padStart(3, "0")}`;
    const invitation = await prisma.invitation.findUnique({ where: { id } });
    if (!invitation) {
      throw new Error(`Не найдено демонстрационное приглашение ${id}`);
    }
    await prisma.invitation.update({
      where: { id },
      data: {
        studentId: demoStudent.id,
        status:
          index % 3 === 0 ? InvitationStatus.ACCEPTED : InvitationStatus.SENT,
        deletedAt: null,
      },
    });
  }

  for (let index = 0; index < DEMO_INTERNSHIP_COUNT; index += 1) {
    const id = `internship-${String(index + 1).padStart(3, "0")}`;
    const internship = await prisma.internship.findUnique({ where: { id } });
    if (!internship) {
      throw new Error(`Не найдена демонстрационная стажировка ${id}`);
    }
    const status = internshipStatusForIndex(index);
    await prisma.internship.update({
      where: { id },
      data: {
        studentId: demoStudent.id,
        status,
        currentStepIndex: stepIndexForStatus(status),
        slaDueAt: new Date("2026-09-01T18:00:00+03:00"),
        closedAt:
          status === InternshipStatus.COMPLETED
            ? new Date("2026-08-12T12:00:00+03:00")
            : null,
        deletedAt: null,
      },
    });
    await prisma.internshipEvent.updateMany({
      where: { internshipId: id, deletedAt: null },
      data: { actorUserId: demoStudent.userId },
    });
  }
}

async function main(): Promise<void> {
  const existingStudents = await prisma.student.count({
    where: { deletedAt: null },
  });
  const existingVacancies = await prisma.vacancy.count({
    where: { deletedAt: null },
  });
  const existingSkills = await prisma.skill.count({
    where: { deletedAt: null },
  });
  const existingInternships = await prisma.internship.count({
    where: { deletedAt: null },
  });
  if (
    existingStudents === 320 &&
    existingVacancies === 42 &&
    existingSkills === 200 &&
    existingInternships === 55
  ) {
    await repairStudentNames();
    const studentsWithoutAchievement = await prisma.student.findMany({
      where: {
        deletedAt: null,
        extId1C: { lte: "VAVT-00300" },
        achievements: { none: { deletedAt: null } },
      },
      select: { id: true, extId1C: true },
    });
    for (const student of studentsWithoutAchievement) {
      const ordinal = Number.parseInt(student.extId1C.replace(/\D/g, ""), 10);
      const isDemoStudent = ordinal === 1;
      const title = isDemoStudent
        ? "Финалист кейс-чемпионата по ВЭД"
        : `Участник студенческой конференции №${ordinal}`;
      const type = isDemoStudent
        ? AchievementType.CASE_CHAMPIONSHIP
        : AchievementType.CONFERENCE;
      await prisma.studentAchievement.upsert({
        where: { id: `achievement-${ordinal}` },
        update: {
          studentId: student.id,
          title,
          type,
          date: new Date("2026-03-15T00:00:00+03:00"),
          deletedAt: null,
        },
        create: {
          id: `achievement-${ordinal}`,
          studentId: student.id,
          title,
          type,
          date: new Date("2026-03-15T00:00:00+03:00"),
        },
      });
    }
    const existingStudentRecords = await prisma.student.findMany({
      where: { deletedAt: null },
      include: {
        program: true,
        skills: {
          where: { deletedAt: null },
          include: { skill: true },
          orderBy: { level: "desc" },
        },
        languages: { where: { deletedAt: null } },
        projects: { where: { deletedAt: null } },
        achievements: { where: { deletedAt: null } },
        internships: {
          where: {
            deletedAt: null,
            status: {
              in: [InternshipStatus.IN_PROGRESS, InternshipStatus.COMPLETED],
            },
          },
          include: { employer: true },
        },
      },
    });
    for (const student of existingStudentRecords) {
      const ordinal = Number.parseInt(student.extId1C.replace(/\D/g, ""), 10);
      for (const template of [
        ResumeTemplate.GENERAL,
        ResumeTemplate.INTERNSHIP,
      ] as const) {
        for (const locale of [ResumeLocale.RU, ResumeLocale.EN] as const) {
          const resumeId = resumeSeedId(ordinal, template, locale);
          const canonicalIds = [
            resumeSeedId(ordinal, ResumeTemplate.GENERAL, ResumeLocale.RU),
            resumeSeedId(ordinal, ResumeTemplate.INTERNSHIP, ResumeLocale.EN),
            resumeSeedId(ordinal, ResumeTemplate.GENERAL, ResumeLocale.EN),
            resumeSeedId(ordinal, ResumeTemplate.INTERNSHIP, ResumeLocale.RU),
          ];
          await prisma.resume.updateMany({
            where: {
              studentId: student.id,
              template,
              locale,
              id: { notIn: canonicalIds },
              deletedAt: null,
            },
            data: {
              deletedAt: new Date(),
              isPublic: false,
              publicSlug: null,
              publishedAt: null,
            },
          });
          const publicSlug =
            ordinal === 1 &&
            template === ResumeTemplate.GENERAL &&
            locale === ResumeLocale.RU
              ? "maria-kuznetsova"
              : null;
          const contentJson = {
            fullName: [student.lastName, student.firstName, student.middleName]
              .filter(Boolean)
              .join(" "),
            headline:
              locale === ResumeLocale.RU
                ? template === ResumeTemplate.INTERNSHIP
                  ? "Кандидат на стажировку"
                  : "Начинающий специалист"
                : template === ResumeTemplate.INTERNSHIP
                  ? "Internship candidate"
                  : "Junior professional",
            summary:
              locale === ResumeLocale.RU
                ? `Студент ВАВТ, ${student.course} курс. Интересуюсь прикладными задачами по направлению «${student.program.title}».`
                : `VAVT ${student.course}-year student focused on applied work in ${student.program.title}.`,
            education: `${student.program.code} · ${student.program.title}`,
            skills: student.skills.map(
              (skill) =>
                `${skill.skill.name} · ${skillLevelLabel(skill.level)}`,
            ),
            languages: student.languages.map(
              (language) => `${language.language} · ${language.level}`,
            ),
            projects: student.projects.map((project) => ({
              title: project.title,
              description: project.description,
              role: project.role,
            })),
            achievements: student.achievements.map(
              (achievement) => achievement.title,
            ),
            experience: student.internships.map((internship) => ({
              title: internship.positionTitle,
              employer: internship.employer.name,
            })),
          } satisfies Prisma.InputJsonObject;
          await prisma.resume.upsert({
            where: { id: resumeId },
            update: {
              template,
              locale,
              title: resumeSeedTitle(template, locale),
              contentJson,
              isPublic: publicSlug !== null,
              publicSlug,
              publishedAt: publicSlug ? new Date() : null,
              deletedAt: null,
            },
            create: {
              id: resumeId,
              studentId: student.id,
              template,
              locale,
              title: resumeSeedTitle(template, locale),
              contentJson,
              version: 1,
              publicSlug,
              isPublic: publicSlug !== null,
              publishedAt: publicSlug ? new Date() : null,
            },
          });
          await prisma.resumeVersion.upsert({
            where: { resumeId_version: { resumeId, version: 1 } },
            update: { contentJson, deletedAt: null },
            create: {
              resumeId,
              version: 1,
              contentJson,
              comment: "Сформировано из цифрового профиля",
            },
          });
        }
      }
    }
    await prisma.systemSetting.upsert({
      where: { key: "staff_in_scope" },
      update: { value: "0.25", deletedAt: null },
      create: { key: "staff_in_scope", value: "0.25" },
    });
    for (const [index, rawText] of [
      "Продвинутые сводные таблицы",
      "Анализ экспортных рынков",
      "Legal English",
    ].entries()) {
      await prisma.skillCandidate.upsert({
        where: { id: `skill-candidate-${index + 1}` },
        update: {
          rawText,
          status: "NEW",
          mappedSkillId: null,
          deletedAt: null,
        },
        create: {
          id: `skill-candidate-${index + 1}`,
          rawText,
          sourceType: SkillCandidateSourceType.VACANCY,
          sourceId: `vacancy-${String(index + 31).padStart(3, "0")}`,
        },
      });
    }
    await ensureDemoStudentPipelineCoverage();
    await repairDemoInternshipHistory();
    await upsertDemoIntegrationRuns();
    await upsertDemoPresentationActivity();
    console.info(
      "Демо-данные уже загружены; презентационный контур приведён к детерминированному состоянию.",
    );
    return;
  }

  const random = new SeededRandom(RANDOM_SEED);
  const [passwordHash, education, skills, employers] = await Promise.all([
    bcrypt.hash(DEMO_PASSWORD, 12),
    upsertFacultiesAndPrograms(),
    upsertSkills(),
    upsertEmployers(),
  ]);
  const { faculties, programs } = education;
  const [, students, vacancies] = await Promise.all([
    upsertDemoUsers(passwordHash, faculties, employers),
    upsertStudents(random, passwordHash, programs, skills),
    upsertVacancies(random, employers, programs, skills),
  ]);
  await Promise.all([
    upsertFunnel(students, vacancies),
    upsertInternships(students, vacancies, employers),
    upsertLaborNormsAndIntegration(),
  ]);
  await ensureDemoStudentPipelineCoverage();
  await repairDemoInternshipHistory();
  await upsertDemoPresentationActivity();

  const counts = {
    students: await prisma.student.count({ where: { deletedAt: null } }),
    skills: await prisma.skill.count({ where: { deletedAt: null } }),
    employers: await prisma.employer.count({ where: { deletedAt: null } }),
    vacancies: await prisma.vacancy.count({ where: { deletedAt: null } }),
    views: await prisma.vacancyView.count({ where: { deletedAt: null } }),
    applications: await prisma.application.count({
      where: { deletedAt: null },
    }),
    invitations: await prisma.invitation.count({ where: { deletedAt: null } }),
    internships: await prisma.internship.count({ where: { deletedAt: null } }),
    laborNorms: await prisma.laborNorm.count({ where: { deletedAt: null } }),
  };
  console.info("Демо-данные загружены", counts);
}

main()
  .catch((error: unknown) => {
    console.error("Не удалось загрузить демо-данные", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
