import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
const root = process.env.TEST_URL || "http://127.0.0.1:3000/";
const errors = [];
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [768, 1024],
    [320, 620],
    [844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width === 390,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto(root, { waitUntil: "networkidle" });
    const capture = async (name) => {
      if (process.env.CAPTURE)
        await page.screenshot({
          path: process.env.CAPTURE + "/" + name + width + ".jpg",
          quality: 93,
        });
    };
    await capture("home");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width === 320)
      assert.ok(
        await page.evaluate(
          () => !document.documentElement.classList.contains("lenis"),
        ),
      );
    if (width === 390 || width === 1440) {
      page.setDefaultTimeout(5000);
      await page.addInitScript(() => {
        window.addEventListener("pagereveal", (event) => {
          if (event.viewTransition)
            event.viewTransition.finished.then(
              () => (document.documentElement.dataset.transition = "finished"),
            );
        });
      });
      const caption = page.locator(".caption");
      await page.route("**/images/still-ridge*.webp", async (route) => {
        await wait(350);
        await route.continue();
      });
      await page.locator(".controls .circle").last().dblclick({ delay: 25 });
      await page.waitForFunction(() =>
        document.querySelector(".caption").textContent.includes("Casa Tierra"),
      );
      await wait(800);
      assert.match(await caption.innerText(), /Casa Tierra/);
      await capture("tierra");
      await page.keyboard.press("ArrowLeft");
      await page.waitForFunction(() =>
        document.querySelector(".caption").textContent.includes("Still Ridge"),
      );
      await page.getByLabel("Show Water Court").click();
      await page.waitForFunction(() =>
        document.querySelector(".caption").textContent.includes("Water Court"),
      );
      await page.locator("nav a").first().click();
      await wait(1600);
      console.log(
        "projects",
        page.url(),
        await page.locator("#projects").boundingBox(),
      );
      await capture("index");
      await page.locator(".works a").first().click();
      await page.waitForURL(root + "projects/dune-house/");
      await wait(950);
      await page.waitForSelector("html[data-transition=finished]");
      await capture("project");
      await page.locator(".project a.circle").click();
      await wait(1600);
      await capture("story");
      await page.locator(".next").click();
      await page.waitForURL(root + "projects/still-ridge/");
      await wait(900);
      await page.locator("nav a").nth(1).click();
      await page.waitForURL(root + "#studio");
      await wait(1400);
      await capture("studio");
      await page.getByText("Back to top").click();
      await wait(1500);
      assert.ok(await page.evaluate(() => scrollY < 2));
      await page.getByRole("link", { name: "Contact", exact: true }).click();
      await wait(1500);
      assert.ok(
        await page
          .locator("footer")
          .evaluate((e) => e.getBoundingClientRect().top < innerHeight),
      );
    }
    console.log(width, "passed");
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
