import { z } from "zod";

export const applicationSchema = z.object({
  vacancyId: z.string().min(1),
  resumeId: z.string().min(1, "Выберите резюме"),
  coverLetter: z
    .string()
    .trim()
    .min(20, "Добавьте минимум 20 символов")
    .max(2_000),
});

export type ApplicationInput = z.infer<typeof applicationSchema>;
