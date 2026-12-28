import { chromium } from "/home/rookiie/.local/share/mise/installs/npm-playwright/1.65.1/node_modules/playwright/index.mjs";
import { mkdirSync } from "node:fs";
import path from "node:path";

const BASE_URL = process.env.E2E_BASE_URL || "http://127.0.0.1:8095";
const SHOT_DIR = process.env.E2E_SHOT_DIR || "";
const EXECUTABLE = process.env.CHROMIUM_PATH || "/usr/bin/chromium";

function assert(cond, msg) {
  if (!cond) throw new Error(`E2E FAIL: ${msg}`);
}

async function run() {
  const browser = await chromium.launch({
    executablePath: EXECUTABLE,
    args: ["--no-sandbox"],
  });

  try {
    // --- Desktop 1280x800 Full Golden Path ---
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const consoleErrs = [];
    const pageErrs = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrs.push(m.text());
    });
    page.on("pageerror", (e) => pageErrs.push(String(e)));

    await page.goto(BASE_URL, { waitUntil: "networkidle" });

    // 1. Hero + Before/After + Sarvam engine panel present
    assert((await page.locator("#heroHeading").textContent()).includes("Tanglish"), "hero headline missing");
    assert((await page.locator(".compare-card").count()) === 2, "Before/After strip missing");
    assert((await page.locator(".model-card").count()) === 3, "Expected 3 Sarvam model cards");

    // 2. Empty state -> Seed 3 sample tasks (<30s value)
    await page.getByRole("button", { name: "Load 3 sample tasks" }).click();
    await page.waitForSelector(".task");
    assert((await page.locator(".task").count()) === 3, "Seed should add 3 tasks");

    // 3. Failure path: blank task submit shows error status
    await page.locator("#taskText").fill("   ");
    await page.locator("#saveBtn").click();
    const errText = await page.locator("#statusBox").textContent();
    assert(errText.includes("Enter or speak a task"), `Expected blank validation error, got ${errText}`);

    // 4. Quick chip -> auto time-word hint -> save -> fallback/live nudge persisted
    await page.locator("#quickChips").getByRole("button", { name: /Naalaiku kaalaila/i }).click();
    await page.waitForFunction(() => !document.getElementById("timeHint").hidden);
    const hint = await page.locator("#timeHintText").textContent();
    assert(hint.toLowerCase().includes("naalaiku kaalaila"), `Unexpected time hint: ${hint}`);

    await page.locator("#saveBtn").click();
    await page.waitForFunction(() => document.querySelectorAll(".task").length === 4);

    // 5. Inline language switch persists via PATCH
    const firstCard = page.locator(".task").first();
    const langSelect = firstCard.locator("select.card-lang-select");
    await langSelect.selectOption("te");
    await page.waitForFunction(() =>
      document.getElementById("statusBox").textContent.includes("Telugu")
    );

    // 6. Snooze -> Done -> Filter -> Reopen -> Delete
    await firstCard.getByRole("button", { name: /Snooze \+10m/i }).click();
    await page.waitForFunction(() =>
      document.querySelector(".task .meta-snooze")?.textContent.includes("Snoozed")
    );

    await firstCard.getByRole("button", { name: /^Done$/i }).click();
    await page.waitForSelector('.task.is-done');

    await page.getByRole("tab", { name: "Done" }).click();
    assert((await page.locator(".task").count()) === 1, "Done filter should show 1 task");

    await page.locator(".task.is-done").getByRole("button", { name: /Reopen/i }).click();
    await page.waitForFunction(() => document.querySelectorAll(".task").length === 0);
    await page.getByRole("tab", { name: "All" }).click();
    assert((await page.locator(".task").count()) === 4, "All filter should show 4 tasks after reopen");

    // 7. Reload persistence
    await page.reload({ waitUntil: "networkidle" });
    assert((await page.locator(".task").count()) === 4, "Tasks must persist across reload");

    // 8. Sarvam Verify Pipeline panel works honestly
    await page.locator("#verifyBtn").click();
    await page.waitForFunction(() => !document.getElementById("verifyResult").hidden);
    const verifyTxt = await page.locator("#verifyResult").textContent();
    assert(verifyTxt.includes("saaras:v4") && verifyTxt.includes("bulbul:v3"), `Verify missing models: ${verifyTxt}`);
    assert((await page.locator(".log-row").count()) >= 1, "Recent call log should populate");

    // 9. Delete one task
    await page.locator(".task").first().locator(".btn-delete").click();
    await page.waitForFunction(() => document.querySelectorAll(".task").length === 3);

    // Overflow & error checks
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    assert(desktopOverflow === 0, `Desktop overflow: ${desktopOverflow}px`);

    if (SHOT_DIR) {
      mkdirSync(SHOT_DIR, { recursive: true });
      await page.screenshot({ path: path.join(SHOT_DIR, "desktop.png"), fullPage: false });
      await page.locator("#engineSection").scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(SHOT_DIR, "engine-proof.png"), fullPage: false });
    }

    const allow503 = process.env.E2E_ALLOW_503 === "1";
    const unexpectedErrs = consoleErrs.filter(
      (msg) => !(allow503 && msg.includes("status of 503"))
    );
    assert(unexpectedErrs.length === 0, `Desktop console errors: ${JSON.stringify(unexpectedErrs)}`);
    assert(pageErrs.length === 0, `Desktop page errors: ${JSON.stringify(pageErrs)}`);
    await ctx.close();

    // --- Mobile 360x800 Check ---
    const mCtx = await browser.newContext({ viewport: { width: 360, height: 800 } });
    const mPage = await mCtx.newPage();
    const mErrs = [];
    mPage.on("pageerror", (e) => mErrs.push(String(e)));
    await mPage.goto(BASE_URL, { waitUntil: "networkidle" });
    const mobileOverflow = await mPage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    assert(mobileOverflow === 0, `Mobile 360px overflow: ${mobileOverflow}px`);
    assert(mErrs.length === 0, `Mobile page errors: ${JSON.stringify(mErrs)}`);
    if (SHOT_DIR) {
      await mPage.screenshot({ path: path.join(SHOT_DIR, "mobile-360.png"), fullPage: false });
    }
    await mCtx.close();

    console.log("E2E Playwright checks PASSED (desktop 1280px + mobile 360px).");
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
