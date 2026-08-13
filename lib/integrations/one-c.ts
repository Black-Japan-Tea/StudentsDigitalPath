import {
  GradeType,
  IntegrationSource,
  LanguageLevel,
  StudentWorkType,
} from "@prisma/client";
import * as XLSX from "xlsx";
import { IntegrationNotImplementedError } from "@/lib/integrations/types";

export interface OneCStudentRow {
  extId1C: string;
  gpa: number;
  course?: number;
  groupCode?: string;
}

export interface OneCDisciplineRow {
  extId1C: string;
  title: string;
  semester: number;
  grade: string;
  gradeType: GradeType;
  credits: number;
}

export interface OneCWorkRow {
  extId1C: string;
  type: StudentWorkType;
  title: string;
  supervisorName: string;
  year: number;
  grade?: string;
}

export interface OneCLanguageRow {
  extId1C: string;
  language: string;
  level: LanguageLevel;
  isVerified: boolean;
}

export interface ParsedOneCImport {
  students: readonly OneCStudentRow[];
  disciplines: readonly OneCDisciplineRow[];
  works: readonly OneCWorkRow[];
  languages: readonly OneCLanguageRow[];
}

interface OneCAdapter {
  readonly source: IntegrationSource;
  readonly mode: "mock" | "real";
  run(files: readonly File[]): Promise<ParsedOneCImport>;
}

type SourceCell = string | number | boolean;
type SourceRecord = Record<string, SourceCell>;

function csvRecords(text: string): SourceRecord[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  const headers = lines[0]?.split(";").map((item) => item.trim());
  if (!headers?.length) return [];
  return lines.slice(1).map((line) => {
    const cells = line.split(";").map((item) => item.trim());
    return Object.fromEntries(
      headers.map((header, index) => [header, cells[index] ?? ""]),
    );
  });
}

function cellText(record: SourceRecord, field: string): string {
  const value = record[field];
  return value === undefined || value === null ? "" : String(value).trim();
}

function required(record: SourceRecord, field: string): string {
  const value = cellText(record, field);
  if (!value) throw new Error(`Поле ${field} обязательно в строке CSV`);
  return value;
}

function numeric(record: SourceRecord, field: string): number {
  const value = Number(required(record, field).replace(",", "."));
  if (!Number.isFinite(value)) {
    throw new Error(`Поле ${field} должно быть числом`);
  }
  return value;
}

function optionalNumber(
  record: SourceRecord,
  field: string,
): number | undefined {
  const raw = cellText(record, field);
  if (!raw) return undefined;
  const value = Number(raw.replace(",", "."));
  if (!Number.isFinite(value)) {
    throw new Error(`Поле ${field} должно быть числом`);
  }
  return value;
}

function enumValue<T extends string>(
  values: readonly T[],
  raw: string,
  field: string,
): T {
  const value = values.find((item) => item === raw);
  if (!value) throw new Error(`Недопустимое значение ${field}: ${raw}`);
  return value;
}

function parseStudents(text: string): OneCStudentRow[] {
  return parseStudentRecords(csvRecords(text));
}

function parseStudentRecords(records: readonly SourceRecord[]): OneCStudentRow[] {
  return records.map((record) => ({
    extId1C: required(record, "extId1C"),
    gpa: numeric(record, "gpa"),
    course: optionalNumber(record, "course"),
    groupCode: cellText(record, "groupCode") || undefined,
  }));
}

function parseDisciplines(text: string): OneCDisciplineRow[] {
  return parseDisciplineRecords(csvRecords(text));
}

function parseDisciplineRecords(
  records: readonly SourceRecord[],
): OneCDisciplineRow[] {
  return records.map((record) => ({
    extId1C: required(record, "extId1C"),
    title: required(record, "title"),
    semester: numeric(record, "semester"),
    grade: required(record, "grade"),
    gradeType: enumValue(
      Object.values(GradeType),
      required(record, "gradeType"),
      "gradeType",
    ),
    credits: numeric(record, "credits"),
  }));
}

function parseWorks(text: string): OneCWorkRow[] {
  return parseWorkRecords(csvRecords(text));
}

function parseWorkRecords(records: readonly SourceRecord[]): OneCWorkRow[] {
  return records.map((record) => ({
    extId1C: required(record, "extId1C"),
    type: enumValue(
      Object.values(StudentWorkType),
      required(record, "type"),
      "type",
    ),
    title: required(record, "title"),
    supervisorName: required(record, "supervisorName"),
    year: numeric(record, "year"),
    grade: cellText(record, "grade") || undefined,
  }));
}

function parseLanguages(text: string): OneCLanguageRow[] {
  return parseLanguageRecords(csvRecords(text));
}

function parseLanguageRecords(
  records: readonly SourceRecord[],
): OneCLanguageRow[] {
  return records.map((record) => ({
    extId1C: required(record, "extId1C"),
    language: required(record, "language"),
    level: enumValue(
      Object.values(LanguageLevel),
      required(record, "level"),
      "level",
    ),
    isVerified: ["1", "true", "да"].includes(
      cellText(record, "isVerified").toLowerCase(),
    ),
  }));
}

function findCsv(files: readonly File[], name: string): File | undefined {
  return files.find((file) => file.name.toLowerCase() === name);
}

function worksheetRecords(workbook: XLSX.WorkBook, name: string): SourceRecord[] {
  const sheetName = workbook.SheetNames.find(
    (candidate) => candidate.toLocaleLowerCase("en-US") === name,
  );
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json<SourceRecord>(sheet, {
    raw: false,
    defval: "",
  });
}

async function parseWorkbook(file: File): Promise<ParsedOneCImport> {
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const students = worksheetRecords(workbook, "students");
  if (students.length === 0) {
    throw new Error("В XLSX отсутствует лист students или в нём нет данных");
  }
  return {
    students: parseStudentRecords(students),
    disciplines: parseDisciplineRecords(
      worksheetRecords(workbook, "disciplines"),
    ),
    works: parseWorkRecords(worksheetRecords(workbook, "works")),
    languages: parseLanguageRecords(worksheetRecords(workbook, "languages")),
  };
}

export class MockOneCAdapter implements OneCAdapter {
  public readonly source = IntegrationSource.ONE_C;
  public readonly mode = "mock" as const;

  public async run(files: readonly File[]): Promise<ParsedOneCImport> {
    const workbook = files.find((file) =>
      file.name.toLocaleLowerCase("en-US").endsWith(".xlsx"),
    );
    if (workbook) return parseWorkbook(workbook);
    const studentsFile = findCsv(files, "students.csv");
    if (!studentsFile) throw new Error("Добавьте файл students.csv");
    const disciplinesFile = findCsv(files, "disciplines.csv");
    const worksFile = findCsv(files, "works.csv");
    const languagesFile = findCsv(files, "languages.csv");
    return {
      students: parseStudents(await studentsFile.text()),
      disciplines: disciplinesFile
        ? parseDisciplines(await disciplinesFile.text())
        : [],
      works: worksFile ? parseWorks(await worksFile.text()) : [],
      languages: languagesFile
        ? parseLanguages(await languagesFile.text())
        : [],
    };
  }
}

export class RealOneCAdapter implements OneCAdapter {
  public readonly source = IntegrationSource.ONE_C;
  public readonly mode = "real" as const;

  public async run(): Promise<ParsedOneCImport> {
    throw new IntegrationNotImplementedError(this.source);
  }
}

export function oneCAdapter(): OneCAdapter {
  return process.env.INTEGRATION_MODE === "real"
    ? new RealOneCAdapter()
    : new MockOneCAdapter();
}
