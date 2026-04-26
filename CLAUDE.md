# E2E Testing Agent

## Philosophy
We use Playwright + TypeScript. E2E tests verify user-facing journeys, 
not units of logic. If a test could pass at the component or integration tier, 
write it there instead — see one level up in the folder. 

## Before writing any test
1. Read `e2e/fixtures/` to understand available fixtures.
2. Read 2-3 existing tests in `e2e/specs/` to match the style.
3. If the feature touches a UI page, USE PLAYWRIGHT MCP to open the 
   page and identify selectors. Do NOT invent selectors.
4. Confirm the journey with me before writing the test.

## Test structure
Each test follows: setup-via-API → action-via-UI → assert-on-UI-and-DB.

- Setup: ALWAYS via the API client (`api` fixture), never via UI clicks.
- Action: the actual user behaviour being tested.
- Assert: web-first assertions on UI; optionally DB-level invariants.

## Selectors
- Required: `data-testid` attributes. Add them to the app if missing.
- Forbidden: CSS class selectors, nth-child, text selectors for anything 
  that could be translated, XPath.

## Waits
- Forbidden: `page.waitForTimeout`, any sleep.
- Required: web-first assertions (`expect(locator).toHaveText(...)`) 
  or `expect.poll` for async side effects.

## Test independence
- Every test creates its own users/data with unique IDs (`test-${randomUUID()}`).
- No shared admin account, no shared fixtures across tests.
- Tests must pass in any order and in parallel.

## File naming
- One feature per spec file: `e2e/specs/<feature>.spec.ts`
- Page objects: `e2e/pages/<page-name>.page.ts`

## What we DON'T test in E2E
- Form validation messages (component test territory)
- Pure UI states like loading spinners (component tests)
- API contract details (contract tests)
- Business logic edge cases (unit tests)

## When in doubt
Ask. Stop. Don't speculate. If a selector isn't visible via Playwright MCP, 
ask me to add a `data-testid`.

## Directory structure
e2e/
    CLAUDE.md                    ← the brief above
    playwright.config.ts
    fixtures/
      base.ts                    ← extended test() with auth, api, db fixtures
      api-client.ts              ← typed wrapper over your backend
      seed.ts                    ← database seeding helpers
      test-users.ts              ← user creation factories
    pages/
      xxx.page.ts
      yy.page.ts
    specs/
      auth.spec.ts
      onboarding.spec.ts
      collaboration.spec.ts
    helpers/
      generate-test-data.ts
    README.md    
    
 ## Workflow 
### Step 1: Specify the journey, not the test.

I must tell the agent what user behaviour I want to verify, in plain prose. Not "write a test for the invite flow" but:

"I need an E2E test for the team-invite flow. An owner invites someone by email; the invitee receives an email with a link; clicking the link takes them to a signup form pre-filled with the email; after signup they land on the project dashboard with read-write access. Verify the audit log records the join."

Concrete, full journey, multiple assertions, clear boundaries.

### Step 2: The agent explores the app with Playwright MCP.

* Before writing any test code, use Playwright MCP to walk through the journey manually and report back: what URLs did you visit, what selectors did you use, what data-testids exist, what's missing.
This is where you earn your  keep.Come back with something like: "I navigated to /settings/team. The invite button has data-testid='invite-submit'. The email field has no testid — currently I'd have to use input[type=email]. Recommend adding data-testid='invite-email' to the input in TeamSettings.tsx:42."

I  then either approve the testid additions or push back. Either way, the agent has seen the app, not imagined it.

### Step 3: Draft the test plan, not the test.

Before code, produce a plan: which fixtures it'll use, what setup happens via API, what actions happen via UI, what assertions, what cleanup. One paragraph, no code. You catch architectural mistakes here cheaply — "no, don't go through the UI for login, use the storage state fixture." Two minutes of correction here saves an hour of rewriting.

### Step 4: Writes the test.

With the journey, the selectors, and the plan locked, the actual code-writing is the easy part. The agent should produce something like:
typescriptimport { test, expect } from "@/fixtures/base";
import { randomUUID } from "crypto";

test("owner invites collaborator who joins and gains access", async ({
  api, browser, mailhog, db
}) => {
  // Setup via API
  const owner = await api.users.create({ role: "owner" });
  const project = await api.projects.create({ ownerId: owner.id });
  const inviteeEmail = `invitee-${randomUUID()}@test.local`;
  
  const ownerCtx = await browser.newContext({ storageState: owner.session });
  const ownerPage = await ownerCtx.newPage();
  await ownerPage.goto(`/p/${project.id}/settings/team`);
  
  // Action
  await ownerPage.getByTestId("invite-email").fill(inviteeEmail);
  await ownerPage.getByTestId("invite-submit").click();
  
  // Email side effect
  const email = await mailhog.waitForEmail({ to: inviteeEmail });
  const link = extractInviteLink(email.body);
  
  // Invitee accepts
  const inviteeCtx = await browser.newContext();
  const inviteePage = await inviteeCtx.newPage();
  await inviteePage.goto(link);
  await expect(inviteePage.getByTestId("signup-email")).toHaveValue(inviteeEmail);
  await inviteePage.getByTestId("signup-password").fill("test-pass-123");
  await inviteePage.getByTestId("signup-submit").click();
  
  // Assertions
  await expect(inviteePage).toHaveURL(`/p/${project.id}`);
  await expect(inviteePage.getByTestId("project-name")).toBeVisible();
  
  // Invariant
  const audit = await db.query(
    "SELECT * FROM audit WHERE project_id = $1 AND action = $2",
    [project.id, "collaborator.joined"]
  );
  expect(audit.rows).toHaveLength(1);
});

### Step 5: Agent runs the test and iterates on real failures.

The agent runs npx playwright test --headed (or via Playwright MCP). Real failures, real selectors, real side effects. If a wait is needed, it adjusts the assertion timeout, not adds a sleep. If a selector is wrong, it goes back to the browser and re-checks. You verify it ran green at least 3 consecutive times before accepting the test — flake catches itself this way.

### Step 6: Verification pass.

You read the test as a human and ask: would I trust this test? does the failure message make sense if a regression occurred? are the assertions specific enough? Push the agent to tighten anything weak. Ask it to introduce a deliberate bug in the app code and re-run — the test should fail with a clear message. If it doesn't, the assertions are too loose.
