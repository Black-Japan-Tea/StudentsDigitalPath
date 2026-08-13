import cron from "node-cron";
const appUrl = process.env.APP_URL ?? "http://app:3000";
const secret = process.env.CRON_SECRET;
if (!secret) throw new Error("CRON_SECRET не настроен");
async function runJob(path: string): Promise<void> {
  try {
    const response = await fetch(`${appUrl}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
    });
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    console.info(`[cron] ${path}: успешно`);
  } catch (error: unknown) {
    console.error(
      `[cron] ${path}: ошибка`,
      error instanceof Error ? error.message : error,
    );
  }
}
cron.schedule(
  "0 2 * * *",
  () => {
    void runJob("/api/jobs/metrics");
  },
  { timezone: "Europe/Moscow" },
);
cron.schedule(
  "*/30 * * * *",
  () => {
    void runJob("/api/jobs/sla");
  },
  { timezone: "Europe/Moscow" },
);
console.info(
  "Фоновый процесс запущен: метрики ежедневно в 02:00, проверка SLA каждые 30 минут",
);
