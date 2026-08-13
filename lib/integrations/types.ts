import type { IntegrationSource } from "@prisma/client";

export interface IntegrationResult {
  source: IntegrationSource;
  recordsIn: number;
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
  diff: { extId1C: string; field: string; expected: string; actual: string }[];
}
export interface IntegrationAdapter {
  readonly source: IntegrationSource;
  readonly mode: "mock" | "real";
  run(files: readonly File[]): Promise<IntegrationResult>;
}
export class IntegrationNotImplementedError extends Error {
  public constructor(source: IntegrationSource) {
    super(`Продуктивный адаптер ${source} не реализован в MVP`);
    this.name = "IntegrationNotImplementedError";
  }
}
