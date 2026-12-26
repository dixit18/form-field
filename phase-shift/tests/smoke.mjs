import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
const errors = [];
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [768, 1024],
    [320, 640],
    [1280, 720],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: width === 390,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    p.setDefaultTimeout(6000);
    await p.goto(process.env.TEST_URL || "http://127.0.0.1:3000/", {
      waitUntil: "networkidle",
    });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const snap = async (name) => {
      if (process.env.CAPTURE)
        await p.screenshot({
          path: process.env.CAPTURE + "/" + name + width + ".jpg",
          quality: 91,
        });
    };
    await snap("ps");
    if (width === 320) assert.equal(await p.locator("video").count(), 0);
    if ([1440, 390].includes(width)) {
      await p.locator(".stop").click();
      assert.ok(await p.locator("video").evaluate((v) => v.paused));
      await p.locator(".focus").click();
      await p.locator("dialog .action").click();
      await p.keyboard.press("Escape");
      await p.locator("nav a").nth(1).click();
      await p.waitForTimeout(1000);
      await p.locator(".row .plus").nth(0).click();
      await p.locator(".row .plus").nth(1).click();
      assert.equal(await p.locator(".warning").count(), 2);
      await snap("agenda");
      await p.locator(".dates button").nth(1).click();
      await p.locator(".row .plus").last().click();
      await p.reload({ waitUntil: "networkidle" });
      await p.locator(".plan").click();
      assert.equal(await p.locator("dialog .row").count(), 4);
      await p.locator("dialog .plus").first().click();
      assert.equal(await p.locator("dialog .warning").count(), 0);
      await snap("drawer");
      const event = p.waitForEvent("download");
      await p.locator("dialog .action").click();
      const ics = await readFile(await (await event).path(), "utf8");
      assert.equal(ics.match(/BEGIN:VEVENT/g).length, 3);
      assert.ok(ics.includes("20270212T150000Z"));
      await p.keyboard.press("Escape");
      await p.locator("nav a").last().click();
      await p.waitForTimeout(900);
      await p.locator("summary").first().click();
      assert.equal(await p.locator("details[open]").count(), 1);
    }
    await p.close();
    console.log(width, "passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
