import type { TestResult } from "./types";

export const typeLabel = { mock: "Mock tests", pyq: "PYQ papers", live: "Live tests" } as const;
export const typeName = { mock: "Mock", pyq: "PYQ", live: "Live" } as const;

export const percent = (value: number | null) => value === null ? "—" : `${value.toLocaleString("en-IN", { maximumFractionDigits: 1 })}%`;
export function testTitle({ title, paperYear, examDay }: Pick<TestResult, "title" | "paperYear" | "examDay">) {
  return `${title}${paperYear !== null ? ` · ${paperYear}` : ""}${examDay !== null ? ` · Day ${examDay}` : ""}`;
}
