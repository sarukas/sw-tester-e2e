/**
 * Pre-test DOM exploration. Open one or more URLs in a headed browser, take a
 * screenshot, and dump a JSON inventory of visible interactives so you can pick
 * stable selectors before writing the test.
 *
 *   npm run probe -- https://example.com
 *   npm run probe -- https://example.com https://example.com/about
 */
import { chromium, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const OUT_ROOT = "probe-output";

type InteractiveItem = {
  tag: string;
  role: string | null;
  type: string | null;
  name: string;
  id: string | null;
  testid: string | null;
  href: string | null;
  placeholder: string | null;
  ariaLabel: string | null;
};

type Findings = {
  url: string;
  finalUrl: string;
  title: string;
  documentLang: string;
  dialogs: { name: string | null; visibleControls: string[] }[];
  interactives: InteractiveItem[];
  error?: string;
};

async function dumpInteractives(page: Page): Promise<Omit<Findings, "url" | "error">> {
  return page.evaluate(() => {
    const visible = (el: Element) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      const s = getComputedStyle(el as HTMLElement);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const trim = (s: string | null | undefined) =>
      (s ?? "").trim().replace(/\s+/g, " ").slice(0, 160);

    const dialogs = Array.from(document.querySelectorAll("[role='dialog']"))
      .filter(visible)
      .map((d) => ({
        name:
          d.getAttribute("aria-label") ||
          d.querySelector("h1,h2,h3")?.textContent?.trim() ||
          null,
        visibleControls: Array.from(d.querySelectorAll("a, button"))
          .filter(visible)
          .map((b) => trim((b as HTMLElement).innerText || b.getAttribute("aria-label"))),
      }));

    const interactives = Array.from(
      document.querySelectorAll(
        "button, a[href], input, [role='button'], [role='link'], [role='searchbox'], [role='textbox']",
      ),
    )
      .filter(visible)
      .slice(0, 200)
      .map((el) => ({
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute("role"),
        type: el.getAttribute("type"),
        name: trim((el as HTMLElement).innerText) || trim(el.getAttribute("aria-label")),
        id: el.id || null,
        testid: el.getAttribute("data-testid"),
        href: (el as HTMLAnchorElement).href || null,
        placeholder: el.getAttribute("placeholder"),
        ariaLabel: el.getAttribute("aria-label"),
      }));

    return {
      finalUrl: location.href,
      title: document.title,
      documentLang: document.documentElement.lang,
      dialogs,
      interactives,
    };
  });
}

async function probe(targetUrl: string): Promise<Findings> {
  const browser = await chromium.launch({ headless: false, slowMo: 150 });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  // tsx injects __name(...) into evaluated function bodies; stub it in the page.
  await context.addInitScript(() => {
    // @ts-expect-error runtime stub for tsx esbuild artifact
    globalThis.__name = (fn: unknown) => fn;
  });
  const page = await context.newPage();
  const url = new URL(targetUrl);
  const dir = join(OUT_ROOT, url.host, encodeURIComponent(url.pathname || "/"));
  await mkdir(dir, { recursive: true });
  let findings: Findings;
  try {
    await page.goto(targetUrl, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
    await page.screenshot({ path: join(dir, "screenshot.png"), fullPage: true });
    const body = await dumpInteractives(page);
    findings = { url: targetUrl, ...body };
  } catch (err) {
    findings = {
      url: targetUrl,
      finalUrl: page.url(),
      title: "",
      documentLang: "",
      dialogs: [],
      interactives: [],
      error: String(err),
    };
  } finally {
    await context.close();
    await browser.close();
  }
  await mkdir(dirname(join(dir, "findings.json")), { recursive: true });
  await writeFile(join(dir, "findings.json"), JSON.stringify(findings, null, 2));
  return findings;
}

async function main() {
  const urls = process.argv.slice(2);
  if (urls.length === 0) {
    console.error("Usage: npm run probe -- <url> [<url> ...]");
    process.exit(2);
  }
  for (const u of urls) {
    process.stdout.write(`probing ${u} ... `);
    const f = await probe(u);
    console.log(f.error ? `error: ${f.error}` : `${f.interactives.length} interactives, ${f.dialogs.length} dialogs`);
  }
  console.log(`\noutput: ${OUT_ROOT}/`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
