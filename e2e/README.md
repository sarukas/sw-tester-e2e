# e2e

This directory holds the test suite. The team brief (`../CLAUDE.md`) governs HOW we write tests; this README covers WHERE things live and HOW to extend the scaffold.

## Layout

| Path | Purpose |
|---|---|
| `fixtures/base.ts` | Extended `test()` with shared fixtures. Grow this with `api`, `db`, auth, etc. |
| `helpers/generate-test-data.ts` | Pure utilities — unique IDs, timestamps, etc. |
| `helpers/probe.ts` | Pre-test DOM exploration script. Run with `npm run probe -- <url>`. |
| `pages/<page>.page.ts` | One page object per logical page. Constructor takes a `Page`, methods return `Locator`s or perform actions. |
| `specs/<feature>.spec.ts` | One spec per feature. Imports `test`/`expect` from `fixtures/base`. |

## Adding fixtures

The shipped `fixtures/base.ts` is intentionally minimal. As your project grows, extend it:

```ts
import { test as base, expect } from "@playwright/test";
import { ApiClient } from "./api-client";
import { Database } from "./db";

type Fixtures = {
  api: ApiClient;
  db: Database;
};

export const test = base.extend<Fixtures>({
  api: async ({}, use) => { /* ... */ },
  db: async ({}, use) => { /* ... */ },
});

export { expect };
```

Tests then import from `../fixtures/base` and get the typed fixtures via destructured arguments:

```ts
test("...", async ({ page, api, db }) => { /* ... */ });
```

## Adapting the brief for third-party targets

When you're testing a site you don't own (no `data-testid`, no API for setup, no DB to assert against), the brief's defaults need relaxing:

- Setup becomes navigation-only.
- DB invariants drop; rely on UI signals.
- Selectors fall back to `getByRole` + accessible name and stable URL fragments.

When this happens, document the exceptions in *your fork's* `CLAUDE.md` so the workflow stays consistent.

## The probe script

`helpers/probe.ts` is a reusable exploratory tool. Point it at any URL; it opens a headed browser, takes a screenshot, and dumps a JSON inventory of visible buttons, links, inputs, and dialog roles. Useful as a one-shot reconnaissance pass before deciding which selectors to lock in.

```bash
npm run probe -- https://your-target.example.com
npm run probe -- https://your-target.example.com /some/path /another
```

Output lands in `probe-output/<host>/` (gitignored).
