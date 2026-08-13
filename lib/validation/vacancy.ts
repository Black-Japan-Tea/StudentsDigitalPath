import { VacancyType, WorkFormat } from "@prisma/client";
import { z } from "zod";
import { ru } from "@/locales/ru";

export const vacancySkillSchema = z.object({
  skillId: z.string().min(1),
  isRequired: z.boolean(),
  minLevel: z.number().int().min(1).max(3),
});

export const vacancyAudienceSchema = z.object({
  minGpa: z.number().min(2).max(5).optional(),
  targetProgramIds: z.array(z.string()),
  targetCourses: z.array(z.number().int().min(1).max(4)),
  skills: z.array(vacancySkillSchema),
});

export const vacancyPublicationSchema = vacancyAudienceSchema
  .extend({
    title: z.string().trim().min(5, ru.validation.vacancyTitle),
    type: z.nativeEnum(VacancyType),
    description: z.string().trim().min(40, ru.validation.vacancyDescription),
    city: z.string().trim().min(2, ru.validation.city),
    workFormat: z.nativeEnum(WorkFormat),
    salaryFromRub: z.number().int().positive().optional(),
    salaryToRub: z.number().int().positive().optional(),
    seats: z.number().int().min(1).max(100),
    skills: z.array(vacancySkillSchema).min(1, ru.validation.vacancySkill),
  })
  .superRefine((value, context) => {
    if (
      value.salaryFromRub !== undefined &&
      value.salaryToRub !== undefined &&
      value.salaryToRub < value.salaryFromRub
    ) {
      context.addIssue({
        code: "custom",
        path: ["salaryToRub"],
        message: ru.validation.salaryRange,
      });
    }
  });

export type VacancyAudienceInput = z.infer<typeof vacancyAudienceSchema>;
export type VacancyPublicationInput = z.infer<
  typeof vacancyPublicationSchema
>;
