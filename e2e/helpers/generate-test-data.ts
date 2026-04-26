import { randomUUID } from "node:crypto";

export const testId = (prefix = "test"): string => `${prefix}-${randomUUID()}`;
