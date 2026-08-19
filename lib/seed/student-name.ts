export interface StudentName {
  firstName: string;
  lastName: string;
  middleName: string;
}

export const femaleStudentNames: readonly StudentName[] = [
  { firstName: "Мария", lastName: "Кузнецова", middleName: "Александровна" },
  { firstName: "Анна", lastName: "Орлова", middleName: "Игоревна" },
  { firstName: "София", lastName: "Соколова", middleName: "Сергеевна" },
  { firstName: "Полина", lastName: "Лебедева", middleName: "Павловна" },
  { firstName: "Елена", lastName: "Волкова", middleName: "Андреевна" },
  { firstName: "Дарья", lastName: "Морозова", middleName: "Михайловна" },
  { firstName: "Виктория", lastName: "Попова", middleName: "Олеговна" },
  { firstName: "Алина", lastName: "Фёдорова", middleName: "Дмитриевна" },
  { firstName: "Екатерина", lastName: "Смирнова", middleName: "Николаевна" },
  { firstName: "Ольга", lastName: "Крылова", middleName: "Романовна" },
  { firstName: "Ирина", lastName: "Белова", middleName: "Викторовна" },
  { firstName: "Наталья", lastName: "Макарова", middleName: "Алексеевна" },
  { firstName: "Татьяна", lastName: "Воронцова", middleName: "Евгеньевна" },
] as const;

export const maleStudentNames: readonly StudentName[] = [
  { firstName: "Алексей", lastName: "Попов", middleName: "Андреевич" },
  { firstName: "Иван", lastName: "Фёдоров", middleName: "Михайлович" },
  { firstName: "Михаил", lastName: "Смирнов", middleName: "Олегович" },
  { firstName: "Дмитрий", lastName: "Крылов", middleName: "Дмитриевич" },
  { firstName: "Никита", lastName: "Белов", middleName: "Сергеевич" },
  { firstName: "Илья", lastName: "Макаров", middleName: "Павлович" },
  { firstName: "Андрей", lastName: "Кузнецов", middleName: "Александрович" },
  { firstName: "Сергей", lastName: "Орлов", middleName: "Игоревич" },
  { firstName: "Павел", lastName: "Соколов", middleName: "Николаевич" },
  { firstName: "Роман", lastName: "Лебедев", middleName: "Романович" },
  { firstName: "Виктор", lastName: "Волков", middleName: "Викторович" },
  { firstName: "Евгений", lastName: "Морозов", middleName: "Алексеевич" },
  { firstName: "Артём", lastName: "Воронцов", middleName: "Евгеньевич" },
] as const;

export function studentNameForOrdinal(ordinal: number): StudentName {
  if (!Number.isInteger(ordinal) || ordinal < 1) {
    throw new Error("Порядковый номер студента должен быть положительным целым числом");
  }
  const names = ordinal % 2 === 1 ? femaleStudentNames : maleStudentNames;
  const genderOrdinal = Math.floor((ordinal - 1) / 2);
  const uniqueVisibleNameCapacity = names.length * names.length;
  if (genderOrdinal >= uniqueVisibleNameCapacity) {
    throw new Error("Исчерпан пул уникальных синтетических имён студентов");
  }
  const firstNameIndex = genderOrdinal % names.length;
  const lastNameIndex = Math.floor(genderOrdinal / names.length);
  const middleNameIndex = (firstNameIndex + lastNameIndex) % names.length;
  const firstNameSource = names[firstNameIndex];
  const lastNameSource = names[lastNameIndex];
  const middleNameSource = names[middleNameIndex];
  if (!firstNameSource || !lastNameSource || !middleNameSource) {
    throw new Error("Не удалось выбрать синтетическое ФИО");
  }
  return {
    firstName: firstNameSource.firstName,
    lastName: lastNameSource.lastName,
    middleName: middleNameSource.middleName,
  };
}
