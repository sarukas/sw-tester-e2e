# sw-tester-e2e

A Playwright + TypeScript E2E testing scaffold designed to pair with Claude Code. Use it as a [GitHub template](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template) for each application or service you test — one repo per target.

## What's in the box

- **`CLAUDE.md`** — the team brief that anchors the workflow. Tells Claude (and humans) the philosophy, selector rules, what NOT to test in E2E, and a six-step authoring loop.
- **`.mcp.json`** — Playwright MCP server config so Claude Code can drive a real browser to explore the app before writing tests.
- **`playwright.config.ts`** — Chromium-only by default, headed locally, traces/video/screenshots retained on failure.
- **`e2e/fixtures/base.ts`** — minimal extended `test()` you grow with `api`, `db`, auth, and other project-specific fixtures.
- **`e2e/helpers/probe.ts`** — a reusable exploratory script. Point it at a URL, get screenshots and a JSON inventory of visible interactives. Useful before writing tests against a UI you don't yet know.
- **`e2e/specs/example.spec.ts`** — one working test against `https://example.com` so the brief's "read 2-3 existing tests" rule has an anchor.

## Quick start

```bash
npm install
npx playwright install chromium
npm run test:headed
```

To explore a site before writing tests:

```bash
npm run probe -- https://your-target.example.com
```

Output lands in `probe-output/` (gitignored).

## Working with Claude Code

This scaffold ships with a `.mcp.json` that wires up the [Playwright MCP server](https://github.com/microsoft/playwright-mcp). When you open this project in Claude Code:

1. Approve the `playwright` MCP server when prompted.
2. Tell Claude what user journey you want tested (in prose — not "write a test for X").
3. Claude will explore the app via MCP, report selectors, draft a plan, and only then write code.

The `CLAUDE.md` file controls how Claude approaches the work — selector policy, the API-setup-then-UI-action pattern, the rule against `waitForTimeout`. Customize it for your team's conventions; commit your changes.

## Per-project customization

Before writing tests against a real target, edit:

- **`playwright.config.ts`** — set `baseURL`, `locale`, `timezoneId` for your app. Add more browser projects if you need cross-browser coverage.
- **`CLAUDE.md`** — adjust the "What we DON'T test" list, the selector policy, and the workflow steps to match your team. Replace the example test in step 4 with one of your own real tests once you have one.
- **`e2e/fixtures/base.ts`** — add `api`, `db`, auth, mailhog, etc. fixtures for your stack.

## Layout

```
.
├── CLAUDE.md                       team brief — read this first
├── .mcp.json                       Playwright MCP wiring
├── playwright.config.ts
├── package.json
├── tsconfig.json
└── e2e/
    ├── README.md                   layout and adaptation notes
    ├── fixtures/base.ts
    ├── helpers/
    │   ├── generate-test-data.ts
    │   └── probe.ts                pre-test exploration script
    ├── pages/                      page objects (one file per page)
    └── specs/
        └── example.spec.ts
```

## Design choices

- **Headed by default locally.** E2E tests are easier to debug when you can see the browser. CI flips to headless via `process.env.CI`.
- **Single worker locally, parallel in CI.** Watching three browser windows fighting for focus is painful; CI doesn't care.
- **Chromium-only baseline.** Add Firefox/WebKit projects when you actually need cross-browser, not before.
- **No path aliases by default.** Relative imports work everywhere; aliases are configured in `tsconfig.json` if you want them, but Playwright's bundler treats them as best-effort.

## License

MIT — see [LICENSE](./LICENSE).
