import { createRequire } from "node:module";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = new URL("../", import.meta.url).pathname.replace(/\/$/, "");
const base = process.env.DEMO_URL || "http://127.0.0.1:3291";
const live = base.startsWith("https:");
const out = process.env.PORTFOLIO_TEST_OUTPUT || root + "/docs/portfolio";
await fs.mkdir(out + "/presentation", { recursive: true });
const browser = await chromium.launch({
  ...(process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE }
    : {}),
  headless: true,
});
let page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
if (!live && process.env.RENDER_REPORTS === "1") {
  for (const id of ["dev-01", "dev-11", "dev-14"]) {
    await page.goto(base + "/portfolio/" + id + "-report.html");
    await page.pdf({
      path: root + "/apps/mobile/public/portfolio/" + id + "-report.pdf",
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate:
        '<div style="width:100%;font-size:8px;text-align:center;color:#666">Fiktives Portfolio-Beispiel · keine Rechtsberatung · Seite <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    });
    await fs.copyFile(
      root + "/apps/mobile/public/portfolio/" + id + "-report.pdf",
      root + "/apps/mobile/dist/portfolio/" + id + "-report.pdf",
    );
  }
}
const errors = [], backendRequests = [], responses = [];
function observe(page) {
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => {
    if (/supabase|modal\.run|googleapis|mistral/.test(r.url())) {
      backendRequests.push(r.url());
    }
  });
  page.on("response", (r) => {
    if (r.status() >= 400) responses.push({ status: r.status(), url: r.url() });
  });
}
for (const width of [1440, 390]) {
  await page.close();
  page = await browser.newPage({
    viewport: { width, height: 1000 },
    isMobile: width < 600,
    hasTouch: width < 600,
    reducedMotion: "reduce",
  });
  observe(page);
  await page.goto(base);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("heading", {
    name: "Recht verstehen. Besser reagieren.",
    exact: true,
  }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".hero-capture img").evaluate((image) => image.decode());
  await page.screenshot({ path: out + `/presentation/after-${width}.png` });
  await page.screenshot({ path: out + `/browser-${width}-home.png` });
  await page.keyboard.press("Tab");
  assert.equal(
    await page.locator(".skip-link").evaluate((el) =>
      document.activeElement === el
    ),
    true,
  );
  await page.keyboard.press("Enter");
  assert.equal(
    await page.locator("#inhalt").evaluate((el) =>
      document.activeElement === el
    ),
    true,
  );
  const order = await page.evaluate(() =>
    [
      "produkt",
      "ios-app",
      "gestaltung",
      "architektur",
      "technische-demo",
      "nachweise",
    ].map((id) => document.getElementById(id).getBoundingClientRect().top)
  );
  assert(
    order.every((top, i) => i === 0 || top > order[i - 1]),
    "Product story must precede the technical demo",
  );
  const gallery = page.getByRole("group", {
    name: "Schritt in der App-Vorschau auswählen",
  });
  const steps = [
    ["Ankommen", "anmeldung"],
    ["Fall aufnehmen", "aufnahme"],
    ["Dokumente ordnen", "fallakte"],
    ["Angaben bestätigen", "belege"],
    ["Einordnung verstehen", "rechenweg"],
    ["Bericht mitnehmen", "bericht"],
  ];
  assert.equal(await gallery.getByRole("button").count(), steps.length);
  async function checkPreview(image, file) {
    const path = `/portfolio/vorschau/${file}.jpg`;
    assert.equal(await image.getAttribute("src"), path);
    await image.evaluate((img) => img.decode());
    assert.deepEqual(
      await image.evaluate((img) => [
        img.naturalWidth, img.naturalHeight, img.closest("a").getAttribute("href"),
      ]),
      [780, 1560, path],
    );
  }
  for (const [title, file] of steps) {
    await gallery.getByRole("button", { name: new RegExp(title) }).click();
    const screenshot = page.locator(".native-preview img");
    await checkPreview(screenshot, file);
    assert((await screenshot.getAttribute("alt")).startsWith(title));
    assert.equal(await gallery.locator("[aria-pressed=true]").count(), 1);
    assert.equal(
      await page.locator(".native-preview figcaption a").getAttribute("href"),
      await screenshot.getAttribute("src"),
    );
    if (file === "fallakte") {
      await page.locator("#ios-app").screenshot({
        path: out + `/presentation/app-flow-${width}.png`,
      });
    }
  }
  const more = page.locator(".more-captures summary");
  await more.click();
  const extra = page.locator(".extra-captures img");
  assert.equal(await extra.count(), 3);
  for (const [i, file] of ["rueckfrage", "widerspruch", "geaendert"].entries()) {
    await extra.nth(i).scrollIntoViewIfNeeded();
    await checkPreview(extra.nth(i), file);
  }
  await more.click();
  const firstScreen = gallery.getByRole("button", { name: /Ankommen/ });
  await firstScreen.focus();
  await page.keyboard.press("Enter");
  assert.equal(await firstScreen.getAttribute("aria-pressed"), "true");
  await page.locator(".native-preview img").evaluate((image) => image.decode());
  assert.equal(await page.locator("html").getAttribute("lang"), "de");
  assert(
    await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth
    ),
  );
  for (
    const [i, title] of [
      "Ein Termin, der nicht zur Frist passt",
      "Wann kam das Schreiben an?",
      "Zwei Belege, zwei Zugangstage",
    ].entries()
  ) {
    await page.getByRole("button", {
      name: new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    }).click();
    await page.getByRole("button", { name: "Angaben prüfen →", exact: true })
      .click();
    const result = page.getByRole("button", {
      name: "Gespeicherte Prüfung ansehen →",
    });
    assert(await result.isDisabled());
    await page.getByRole("button", {
      name: "Alle sichtbaren Angaben bestätigen",
    }).click();
    await result.click();
    if (i === 0) {
      await page.getByText("28.02.2027", { exact: true }).waitFor();
      await page.getByText("01.12.2026", { exact: true }).waitFor();
    } else {await page.getByRole("heading", {
        name: "Hier bleibt die Berechnung offen.",
      }).waitFor();}
    assert(
      await page.evaluate(() =>
        document.documentElement.scrollWidth <= window.innerWidth
      ),
    );
    await page.locator("#walkthrough").screenshot({
      path: out + `/browser-${width}-case-${i + 1}.png`,
    });
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Bericht als PDF herunterladen ↓" })
      .click();
    const download = await downloadPromise;
    assert((await download.suggestedFilename()).endsWith(".pdf"));
    await page.reload();
    await page.getByRole("heading", {
      name: i === 0
        ? "Termine mit Rechenweg."
        : "Hier bleibt die Berechnung offen.",
    }).waitFor();
  }
  await page.evaluate(() =>
    localStorage.setItem(
      "recht-papier-public-demo-v1",
      JSON.stringify({
        selected: "dev-01",
        step: 3,
        confirmed: [0, 0, -1, 999],
      }),
    )
  );
  await page.reload();
  await page.getByRole("heading", {
    name: "Welche Angaben stehen im Dokument?",
  }).waitFor();
  assert(
    await page.getByRole("button", { name: "Gespeicherte Prüfung ansehen →" })
      .isDisabled(),
  );
  await page.goto(base + "/portfolio/architecture.html");
  await page.getByRole("heading", {
    name: "Architektur und überprüfbare Beiträge",
    exact: true,
  }).waitFor();
  assert(
    await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth
    ),
  );
  await page.goto(base);
  await page.getByRole("link", { name: "Impressum", exact: true }).click();
  await page.getByRole("heading", { name: "Impressum · Portfolio-Entwurf" })
    .waitFor();
  await page.getByRole("link", { name: "Datenschutz", exact: true }).click();
  await page.getByRole("heading", { name: "Datenschutz · Portfolio-Entwurf" })
    .waitFor();
  await page.getByRole("button", { name: "Demo-Fortschritt löschen" }).click();
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem("recht-papier-public-demo-v1")
    ),
    null,
  );
}
assert.deepEqual(errors, []);
assert.deepEqual(backendRequests, []);
assert.deepEqual(responses, []);
await fs.writeFile(
  out +
    (live ? "/browser-live-verification.json" : "/browser-verification.json"),
  JSON.stringify(
    {
      executed_at: new Date().toISOString(),
      url: base,
      corrupt_storage_checked: true,
      architecture_checked: true,
      browser: "Brave/Chromium",
      viewports: [1440, 390],
      cases_per_viewport: 3,
      app_previews_per_viewport: 9,
      presentation_order_checked: true,
      pdf_downloads: 6,
      persistence_checked: true,
      private_backend_requests: backendRequests,
      page_errors: errors,
      http_errors: responses,
    },
    null,
    2,
  ) + "\n",
);
await browser.close();
console.log(
  "Six case flows, PDF downloads, storage and legal panels passed; no backend calls or page errors.",
);
