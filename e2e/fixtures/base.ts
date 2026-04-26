import { test as base, expect } from "@playwright/test";

// Extend this with project-specific fixtures (api client, db, auth, mailhog, etc.).
// See e2e/README.md for the pattern.
export const test = base;

export { expect };
