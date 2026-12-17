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
  const browserWarnings = [];
  page.on("console", message => { if (message.type() === "warning") browserWarnings.push(message.text()); });
  page.setDefaultTimeout(7000);
  await page.goto("http://127.0.0.1:5183");
  await page.getByRole("button", { name: "New Markdown note" }).click();
  await page.getByRole("textbox", { name: "Note name" }).fill("Findings");
  await page.getByRole("textbox", { name: "Note name" }).press("Enter");
  await page.getByRole("textbox", { name: "Markdown note editor" }).waitFor();

  const createFolder = async (name) => {
    await page.getByRole("button", { name: "New folder", exact: true }).click();
    const input = page.getByRole("textbox", { name: "Folder name" });
    await input.fill(name);
    await input.press("Enter");
    await page.getByRole("button", { name, exact: true }).waitFor();
  };
  await createFolder("Parent");
  await page.getByRole("button", { name: "Parent", exact: true }).click({ button: "right" });
  await page.getByRole("menuitem", { name: "New subfolder" }).click();
  const childFolder = page.getByRole("textbox", { name: "Folder name" });
  await childFolder.fill("Child");
  await childFolder.press("Enter");
  await page.getByRole("button", { name: "Child", exact: true }).waitFor();
  await page.getByRole("button", { name: "Child", exact: true }).click();
  await page.getByRole("button", { name: "Child", exact: true }).click({ button: "right" });
  await page.getByRole("menuitem", { name: "New note here" }).click();
  const nestedNote = page.getByRole("textbox", { name: "Note name" });
  await nestedNote.fill("Nested");
  await nestedNote.press("Enter");
  await page.waitForFunction(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open("marnote-web", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const request = db.transaction("workspace", "readonly").objectStore("workspace").get("default");
    const tree = await new Promise(resolve => { request.onsuccess = () => resolve(request.result?.tree); });
    const hasEntry = entries => entries.some(entry => entry.path === "Parent/Child/Nested.md" || hasEntry(entry.children ?? []));
    return hasEntry(tree?.entries ?? []);
  });
  const nestedState = await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open("marnote-web", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const tx = db.transaction(["workspace", "files"], "readonly");
    return { tree: await new Promise(resolve => { const r = tx.objectStore("workspace").get("default"); r.onsuccess = () => resolve(r.result?.tree); }), files: await new Promise(resolve => { const r = tx.objectStore("files").getAll(); r.onsuccess = () => resolve(r.result); }) };
  });
  const hasEntry = (entries, path) => entries.some(entry => entry.path === path || hasEntry(entry.children ?? [], path));
  assert(hasEntry(nestedState.tree.entries, "Parent/Child/Nested.md"));
  assert(nestedState.files.some(file => file.path === "Parent/Child/Nested.md"));
  const nestedRow = page.locator('[data-path="Parent/Child/Nested.md"]');
  const childRow = page.locator('[data-path="Parent/Child"]');
  if (!(await childRow.count())) await page.locator('[data-path="Parent"]').click();
  if (!(await nestedRow.count())) await childRow.click();
  await page.getByRole("button", { name: "Nested.md", exact: true }).waitFor();
  await page.getByRole("button", { name: "Child", exact: true }).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Rename", exact: true }).click();
  const renameFolder = page.getByRole("textbox", { name: "Folder name" });
  await renameFolder.fill("Renamed");
  await renameFolder.press("Enter");
  await page.getByRole("button", { name: "Renamed", exact: true }).waitFor();
  const renamedEntries = await page.evaluate(async () => {
    const request = globalThis.indexedDB.open("marnote-web", 1);
    const db = await new Promise(resolve => { request.onsuccess = () => resolve(request.result); });
    const read = db.transaction("workspace", "readonly").objectStore("workspace").get("default");
    return await new Promise(resolve => { read.onsuccess = () => resolve(read.result?.tree.entries); });
  });
  assert(hasEntry(renamedEntries, "Parent/Renamed/Nested.md"));
  const renamedFiles = await page.evaluate(async () => {
    const request = globalThis.indexedDB.open("marnote-web", 1);
    const db = await new Promise(resolve => { request.onsuccess = () => resolve(request.result); });
    const read = db.transaction("files", "readonly").objectStore("files").getAll();
    return await new Promise(resolve => { read.onsuccess = () => resolve(read.result); });
  });
  assert(renamedFiles.some(file => file.path === "Parent/Renamed/Nested.md"));

  const editor = page.getByRole("textbox", { name: "Markdown note editor" });
  await editor.fill("# Saving during folder creation");
  await page.waitForTimeout(620);
  await createFolder("ClickFolder");
  const clickFolderRow = page.locator('[data-path="Parent/Renamed/ClickFolder"]');
  if (!(await clickFolderRow.count())) await page.locator('[data-path="Parent/Renamed"]').click();
  await clickFolderRow.click();
  await page.waitForTimeout(700);
  assert.equal(await page.getByRole("alert").filter({ hasText: "File was modified externally" }).count(), 0);
  await page.getByRole("button", { name: "Findings.md", exact: true }).click();
  await page.waitForFunction(() => globalThis.document.querySelector(".address-location")?.textContent?.includes("Findings.md"));

  await context.setOffline(true);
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
  assert(!browserWarnings.some(message => message.includes("forwardRef render functions accept exactly two parameters")));
  assert(!browserWarnings.some(message => message.includes("Duplicate extension names found: ['link']")));
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
