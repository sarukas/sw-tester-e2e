import { test, expect } from "../fixtures/base";

// Replace this with your first real test. The shape below demonstrates the
// pattern from CLAUDE.md: a single user-visible journey, role-based selectors,
// web-first assertions, no sleeps, no CSS classes.
test("example.com loads with the expected hero content", async ({ page }) => {
  await page.goto("https://example.com");

  await expect(page).toHaveTitle("Example Domain");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Example Domain");
  await expect(page.getByRole("link", { name: /learn more/i })).toHaveAttribute(
    "href",
    /iana\.org/,
  );
});
