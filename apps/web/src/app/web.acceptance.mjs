import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import http from "node:http";
import { execPath } from "node:process";
import { URL, fileURLToPath } from "node:url";

const vite = fileURLToPath(new URL("../../node_modules/vite/bin/vite.js", import.meta.url));
const server = spawn(execPath, [vite, "--host", "127.0.0.1", "--port", "5183", "--strictPort"], { stdio: "ignore" });
let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      ready = await new Promise((resolve) => {
        const req = http.get("http://127.0.0.1:5183", (res) => {
          resolve(res.statusCode === 200);
        });
        req.on("error", () => resolve(false));
        req.setTimeout(1000, () => { req.destroy(); resolve(false); });
      });
    } catch { /* server starting */ }
    if (ready) break;
    await delay(200);
  }
  assert(ready, "web dev server did not start");
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:5183");
  await page.getByRole("button", { name: "New Markdown note" }).click();
  await page.getByRole("textbox", { name: "Note name" }).fill("Findings");
  await page.getByRole("textbox", { name: "Note name" }).press("Enter");
  await page.getByRole("textbox", { name: "Markdown note editor" }).waitFor();

  await context.setOffline(true);
  const editor = page.getByRole("textbox", { name: "Markdown note editor" });
  await editor.fill("# Offline acceptance\n\nA searchable browser note.");
  await page.getByText("Saved", { exact: true }).waitFor({ timeout: 5000 });
  await context.setOffline(false);
  await page.evaluate(() => {
    const key = "marnote-tabs:/";
    const saved = JSON.parse(globalThis.localStorage.getItem(key));
    saved.drafts[saved.active] = "";
    saved.originals[saved.active] = "";
    saved.dirty = [];
    globalThis.localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await editor.waitFor();
  assert.match(await editor.innerText(), /Offline acceptance/);
  assert.match(await page.locator(".address-location").innerText(), /Findings.md/);

  const mentionsToggle = page.getByRole("button", { name: "Linked mentions" });
  const mentions = page.getByRole("region", { name: "Linked mentions" });
  const sourceToggle = page.getByRole("button", { name: "Toggle Markdown source view" });
  await mentions.waitFor();
  assert.equal(await mentionsToggle.getAttribute("aria-pressed"), "true");
  await mentionsToggle.click();
  await mentions.waitFor({ state: "detached" });

  await page.reload();
  await editor.waitFor();
  assert.equal(await mentionsToggle.getAttribute("aria-pressed"), "false");
  assert.equal(await mentions.count(), 0);
  await sourceToggle.click();
  assert.match(await page.getByLabel("Markdown source", { exact: true }).innerText(), /# Offline acceptance/);
  assert.equal(await mentions.count(), 0);
  await mentionsToggle.press("Space");
  await mentions.waitFor();
  assert.equal(await mentionsToggle.getAttribute("aria-pressed"), "true");
  await sourceToggle.click();
  await mentions.waitFor();
  await page.getByRole("button", { name: "Search workspace" }).click();
  await page.getByRole("textbox", { name: /Search/ }).fill("Offline acceptance");
  await page.getByText("Findings", { exact: true }).last().waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Copy note link or path" }).click();
  await page.getByRole("menuitem", { name: "Copy internal link" }).waitFor();
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
