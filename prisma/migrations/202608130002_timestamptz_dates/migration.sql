ALTER TABLE "StudentProject"
  ALTER COLUMN "periodFrom" TYPE TIMESTAMPTZ(3)
    USING ("periodFrom"::timestamp AT TIME ZONE 'Europe/Moscow'),
  ALTER COLUMN "periodTo" TYPE TIMESTAMPTZ(3)
    USING ("periodTo"::timestamp AT TIME ZONE 'Europe/Moscow');

ALTER TABLE "StudentAchievement"
  ALTER COLUMN "date" TYPE TIMESTAMPTZ(3)
    USING ("date"::timestamp AT TIME ZONE 'Europe/Moscow');

ALTER TABLE "Internship"
  ALTER COLUMN "dateFrom" TYPE TIMESTAMPTZ(3)
    USING ("dateFrom"::timestamp AT TIME ZONE 'Europe/Moscow'),
  ALTER COLUMN "dateTo" TYPE TIMESTAMPTZ(3)
    USING ("dateTo"::timestamp AT TIME ZONE 'Europe/Moscow');

ALTER TABLE "MetricSnapshot"
  ALTER COLUMN "date" TYPE TIMESTAMPTZ(3)
    USING ("date"::timestamp AT TIME ZONE 'Europe/Moscow');
