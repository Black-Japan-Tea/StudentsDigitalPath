"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, FileText, Filter, Sparkles } from "lucide-react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { createEmployerVacancyAction } from "@/app/(dashboard)/employer/vacancies/actions";
import { VacancyAudiencePreview } from "@/components/employer/vacancy-audience-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { useToast } from "@/components/ui/toast";
import { skillLevelLabel } from "@/lib/profile/skill-level";
import {
  vacancyAudienceSchema,
  vacancyPublicationSchema,
  type VacancyAudienceInput,
  type VacancyPublicationInput,
} from "@/lib/validation/vacancy";
import { ru } from "@/locales/ru";

interface VacancyPublicationFormProps {
  options: {
    programs: readonly { id: string; title: string; code: string }[];
    skills: readonly { id: string; name: string }[];
  };
}

const steps = [
  { number: 1, title: ru.employer.wizardDescription, icon: FileText },
  { number: 2, title: ru.employer.wizardSkills, icon: Sparkles },
  { number: 3, title: ru.employer.wizardFilters, icon: Filter },
  { number: 4, title: ru.employer.wizardAudience, icon: Eye },
] as const;

export function VacancyPublicationForm({
  options,
}: VacancyPublicationFormProps): React.ReactElement {
  const router = useRouter();
  const { notify } = useToast();
  const [selectedSkills, setSelectedSkills] = useState<
    VacancyPublicationInput["skills"]
  >([]);
  const {
    register,
    getValues,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<VacancyPublicationInput>({
    resolver: zodResolver(vacancyPublicationSchema),
    defaultValues: {
      title: "",
      type: "INTERNSHIP",
      description: ru.employer.defaultVacancyDescription,
      city: ru.common.defaultCity,
      workFormat: "HYBRID",
      salaryFromRub: undefined,
      salaryToRub: undefined,
      minGpa: 4,
      targetProgramIds: [],
      targetCourses: [],
      seats: 2,
      skills: [],
    },
    shouldUnregister: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  function selectedSkill(skillId: string): VacancyPublicationInput["skills"][number] | undefined {
    return selectedSkills.find((skill) => skill.skillId === skillId);
  }

  function setSkillSelected(skillId: string, selected: boolean): void {
    const current = getValues("skills");
    const nextSkills = selected
      ? [...current, { skillId, isRequired: false, minLevel: 2 as const }]
      : current.filter((skill) => skill.skillId !== skillId);
    setValue("skills", nextSkills, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
    setSelectedSkills(nextSkills);
  }

  function updateSkill(
    skillId: string,
    update: Partial<Pick<VacancyPublicationInput["skills"][number], "isRequired" | "minLevel">>,
  ): void {
    const nextSkills = selectedSkills.map((skill) =>
      skill.skillId === skillId ? { ...skill, ...update } : skill,
    );
    setValue(
      "skills",
      nextSkills,
      { shouldDirty: true, shouldTouch: true, shouldValidate: true },
    );
    setSelectedSkills(nextSkills);
  }

  function updateVacancyType(value: string): void {
    if (value !== "INTERNSHIP" && value !== "PRACTICE" && value !== "JOB")
      return;
    setValue("type", value, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  }

  function updateWorkFormat(value: string): void {
    if (value !== "HYBRID" && value !== "ONSITE" && value !== "REMOTE")
      return;
    setValue("workFormat", value, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  }

  function updateSkillLevel(skillId: string, value: string): void {
    const level = Number(value);
    if (level !== 1 && level !== 2 && level !== 3) return;
    updateSkill(skillId, { minLevel: level });
  }

  function audienceInput(): VacancyAudienceInput | null {
    const values = getValues();
    const skills = selectedSkills.filter(
      (skill) =>
        skill.skillId.length > 0 &&
        Number.isInteger(skill.minLevel) &&
        skill.minLevel >= 1 &&
        skill.minLevel <= 3,
    );
    const parsed = vacancyAudienceSchema.safeParse({
      minGpa:
        typeof values.minGpa === "number" && values.minGpa > 0
          ? values.minGpa
          : undefined,
      targetProgramIds: Array.isArray(values.targetProgramIds)
        ? values.targetProgramIds
        : [],
      targetCourses: (
        Array.isArray(values.targetCourses)
          ? values.targetCourses
          : values.targetCourses === undefined
            ? []
            : [values.targetCourses]
      ).filter((course) => course >= 1 && course <= 4),
      skills,
    });
    if (parsed.success) {
      clearErrors("root");
      return parsed.data;
    }
    setError("root", { message: parsed.error.issues[0]?.message });
    return null;
  }

  const submit: SubmitHandler<VacancyPublicationInput> = async (
    input,
  ): Promise<void> => {
    try {
      const parsed = vacancyPublicationSchema.safeParse({
        ...input,
        targetProgramIds: Array.isArray(input.targetProgramIds)
          ? input.targetProgramIds
          : [],
        targetCourses: (
          Array.isArray(input.targetCourses)
            ? input.targetCourses
            : input.targetCourses === undefined
              ? []
              : [input.targetCourses]
        ).filter((course) => course >= 1 && course <= 4),
        skills: selectedSkills,
      });
      if (!parsed.success) {
        setError("root", { message: parsed.error.issues[0]?.message });
        return;
      }
      const vacancyId = await createEmployerVacancyAction(parsed.data);
      router.push(`/employer/vacancies/${vacancyId}?created=1`);
      router.refresh();
    } catch (error: unknown) {
      notify("error", ru.common.actionFailed);
      setError("root", {
        message:
          error instanceof Error ? error.message : ru.common.unknownError,
      });
    }
  };

  async function submitCurrentValues(): Promise<void> {
    if (isSubmitting) return;
    const values = getValues();
    const parsed = vacancyPublicationSchema.safeParse({
      ...values,
      minGpa:
        typeof values.minGpa === "number" && values.minGpa > 0
          ? values.minGpa
          : undefined,
      targetProgramIds: Array.isArray(values.targetProgramIds)
        ? values.targetProgramIds
        : [],
      targetCourses: (
        Array.isArray(values.targetCourses)
          ? values.targetCourses
          : values.targetCourses === undefined
            ? []
            : [values.targetCourses]
      ).filter((course) => course >= 1 && course <= 4),
      skills: selectedSkills,
    });
    if (!parsed.success) {
      setError("root", { message: parsed.error.issues[0]?.message });
      return;
    }
    setIsSubmitting(true);
    try {
      await submit(parsed.data);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-3 overflow-x-auto">
        {steps.map((step, index) => (
          <div className="flex items-center gap-3" key={step.number}>
            <Badge className="gap-2 px-4 py-2">
              <step.icon className="h-4 w-4" />
              {step.number}. {step.title}
            </Badge>
            {index < steps.length - 1 ? (
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            ) : null}
          </div>
        ))}
      </div>
      <form
        id="vacancy-publication-form"
        className="grid gap-6 xl:grid-cols-[1fr_360px]"
        onSubmit={(event) => {
          event.preventDefault();
          void submitCurrentValues();
        }}
        noValidate
      >
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>1. {ru.employer.wizardDescription}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field
                className="sm:col-span-2"
                label={ru.common.title}
                error={errors.title?.message}
              >
                <Input id="title" {...register("title")} />
              </Field>
              <Field label={ru.vacancies.type}>
                <SelectField
                  ariaLabel={ru.vacancies.type}
                  defaultValue="INTERNSHIP"
                  id="type"
                  name="type"
                  onValueChange={updateVacancyType}
                  options={[
                    { value: "INTERNSHIP", label: ru.employer.internshipType },
                    { value: "PRACTICE", label: ru.employer.practiceType },
                    { value: "JOB", label: ru.employer.jobType },
                  ]}
                />
              </Field>
              <Field label={ru.common.city} error={errors.city?.message}>
                <Input id="city" {...register("city")} />
              </Field>
              <Field label={ru.common.format}>
                <SelectField
                  ariaLabel={ru.common.format}
                  defaultValue="HYBRID"
                  id="workFormat"
                  name="workFormat"
                  onValueChange={updateWorkFormat}
                  options={[
                    { value: "HYBRID", label: ru.employer.hybrid },
                    { value: "ONSITE", label: ru.employer.onsite },
                    { value: "REMOTE", label: ru.employer.remote },
                  ]}
                />
              </Field>
              <Field label={ru.employer.seats} error={errors.seats?.message}>
                <Input
                  id="seats"
                  type="number"
                  {...register("seats", { valueAsNumber: true })}
                />
              </Field>
              <Field
                label={ru.employer.salaryFrom}
                error={errors.salaryFromRub?.message}
              >
                <Input
                  id="salaryFromRub"
                  type="number"
                  {...register("salaryFromRub", {
                    setValueAs: optionalNumber,
                  })}
                />
              </Field>
              <Field
                label={ru.employer.salaryTo}
                error={errors.salaryToRub?.message}
              >
                <Input
                  id="salaryToRub"
                  type="number"
                  {...register("salaryToRub", { setValueAs: optionalNumber })}
                />
              </Field>
              <Field
                className="sm:col-span-2"
                label={ru.common.description}
                error={errors.description?.message}
              >
                <textarea
                  className="min-h-40 w-full rounded-lg border border-input bg-background p-3"
                  id="description"
                  {...register("description")}
                />
              </Field>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>2. {ru.employer.wizardSkills}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted-foreground">
                {ru.employer.skillRequirementHint}
              </p>
              <div className="grid max-h-[520px] gap-2 overflow-y-auto">
                {options.skills.slice(0, 40).map((skill) => {
                  const selected = selectedSkill(skill.id);
                  return (
                    <div
                      className="grid grid-cols-[auto_1fr] items-center gap-3 rounded-lg border border-border p-3 text-sm sm:grid-cols-[auto_1fr_auto_auto]"
                      key={skill.id}
                    >
                      <input
                        className="h-4 w-4 accent-primary"
                        type="checkbox"
                        name={`skill-selection-${skill.id}`}
                        checked={selected !== undefined}
                        onChange={(event) =>
                          setSkillSelected(skill.id, event.target.checked)
                        }
                        aria-label={skill.name}
                      />
                      <span className="min-w-0">{skill.name}</span>
                      <label className="flex items-center gap-2">
                        <input
                          className="h-4 w-4 accent-primary"
                          type="checkbox"
                          checked={selected?.isRequired ?? false}
                          disabled={!selected}
                          onChange={(event) =>
                            updateSkill(skill.id, {
                              isRequired: event.target.checked,
                            })
                          }
                        />
                        {ru.employer.required}
                      </label>
                      <SelectField
                        ariaLabel={`${ru.common.level} ${skill.name}`}
                        className="h-9 w-full sm:w-40"
                        value={String(selected?.minLevel ?? 2)}
                        disabled={!selected}
                        name={`skill-level-${skill.id}`}
                        onValueChange={(value) =>
                          updateSkillLevel(skill.id, value)
                        }
                        options={[1, 2, 3].map((level) => ({
                          value: String(level),
                          label: skillLevelLabel(level),
                        }))}
                      />
                    </div>
                  );
                })}
              </div>
              {errors.skills?.message ? (
                <p className="mt-3 text-sm text-destructive">
                  {errors.skills.message}
                </p>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>3. {ru.employer.candidateFilters}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label={ru.employer.gpaFrom} error={errors.minGpa?.message}>
                <Input
                  id="minGpa"
                  type="number"
                  step="0.1"
                  {...register("minGpa", { setValueAs: optionalNumber })}
                />
              </Field>
              <div className="space-y-2">
                <Label>{ru.employer.courses}</Label>
                <div className="flex gap-3">
                  {[1, 2, 3, 4].map((course) => (
                    <label
                      className="flex h-11 w-11 items-center justify-center rounded-lg border border-border has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
                      key={course}
                    >
                      <input
                        className="sr-only"
                        type="checkbox"
                        value={course}
                        {...register("targetCourses", { valueAsNumber: true })}
                      />
                      {course}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>{ru.employer.programs}</Label>
                <div className="grid gap-2">
                  {options.programs.map((program) => (
                    <label
                      className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm"
                      key={program.id}
                    >
                      <input
                        className="h-4 w-4 accent-primary"
                        type="checkbox"
                        value={program.id}
                        {...register("targetProgramIds")}
                      />
                      {program.code} · {program.title}
                    </label>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <aside>
          <Card className="sticky top-28">
            <CardHeader>
              <CardTitle>4. {ru.employer.audiencePreview}</CardTitle>
            </CardHeader>
            <CardContent>
              <VacancyAudiencePreview getInput={audienceInput} />
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                {ru.employer.audienceHint}
              </p>
              {errors.root?.message ? (
                <p className="mt-4 text-sm text-destructive">
                  {errors.root.message}
                </p>
              ) : null}
              <Button
                className="mt-5 w-full"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? ru.common.loading
                  : ru.employer.submitModeration}
              </Button>
            </CardContent>
          </Card>
        </aside>
      </form>
    </>
  );
}

function optionalNumber(value: string | number): number | undefined {
  if (value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}): React.ReactElement {
  const childId =
    typeof children === "object" && children !== null && "props" in children
      ? (children.props as { id?: string }).id
      : undefined;
  return (
    <div className={`space-y-2 ${className ?? ""}`}>
      <Label htmlFor={childId}>{label}</Label>
      {children}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
