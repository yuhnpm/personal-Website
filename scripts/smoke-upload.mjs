import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// Requires the running frontend and API. Only the uniquely named test document is removed.
const base = (process.env.TEST_SITE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const origin = new URL(base).origin;
const chrome = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const credentialPath = process.env.TEST_CREDENTIAL_FILE || "data/initial-admin.txt";
const credentialText = process.env.TEST_ADMIN_PASSWORD ? "" : await readFile(credentialPath, "utf8");
const username = process.env.TEST_ADMIN_USERNAME || credentialText.match(/账号：(.+)/)?.[1];
const password = process.env.TEST_ADMIN_PASSWORD || credentialText.match(/密码：(.+)/)?.[1];
if (!username || !password) throw new Error("Provide test administrator credentials.");
const title = "界面测试-" + randomUUID();
const root = await mkdtemp(path.join(tmpdir(), "product-notes-ui-test-"));
const debugPort = 52000 + Math.floor(Math.random() * 7000);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let browser, socket, cookie, slug;

async function waitFor(check, label, timeout = 30000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { const value = await check(); if (value) return value; } catch { /* retry during navigation */ }
    await sleep(200);
  }
  throw new Error("Timed out: " + label);
}
async function adminFetch(route, method = "GET") {
  return fetch(base + route, { method, headers: { Origin: origin, ...(cookie ? { Cookie: cookie } : {}) } });
}
try {
  const login = await fetch(base + "/api/admin/login", { method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
  if (!login.ok) throw new Error("Test administrator login failed: " + login.status);
  cookie = login.headers.get("set-cookie").split(";")[0];
  const file = path.join(root, "test.md");
  await writeFile(file, "# 测试正文\n\n后台发布验证");
  browser = spawn(chrome, ["--headless=new", "--disable-gpu", "--disable-background-networking", "--no-first-run",
    "--disable-breakpad", "--disable-crashpad-for-testing",
    "--remote-debugging-port=" + debugPort, "--user-data-dir=" + path.join(root, "chrome"), "about:blank"],
    { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
  let browserError = "";
  browser.stderr.on("data", (chunk) => { browserError = (browserError + chunk).slice(-2000); });
  browser.on("exit", (code) => { if (code && code !== 0) console.error(browserError); });
  const targets = await waitFor(async () => (await fetch("http://127.0.0.1:" + debugPort + "/json/list")).json(), "Chrome", 15000);
  socket = new WebSocket(targets.find((target) => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data), request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message)); else request.resolve(message.result);
  };
  const command = (method, params = {}) => new Promise((resolve, reject) => {
    const key = ++id; pending.set(key, { resolve, reject }); socket.send(JSON.stringify({ id: key, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const setInput = (selector, value) => evaluate("(() => { const el = document.querySelector(" + JSON.stringify(selector) +
    "); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, " + JSON.stringify(value) +
    "); el.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await command("Page.enable");
  await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await command("Page.navigate", { url: base + "/admin" });
  await waitFor(() => evaluate("Boolean(document.querySelector('.admin-auth-form'))"), "login page");
  await sleep(700);
  await setInput("input[autocomplete=username]", username);
  await setInput("input[autocomplete=current-password]", password);
  await evaluate("document.querySelector('.admin-auth-form').requestSubmit()");
  await waitFor(() => evaluate("Boolean(document.querySelector('.manager-form'))"), "authenticated console");
  if (process.env.PREVIEW_IMAGE) {
    await sleep(500);
    const screenshot = await command("Page.captureScreenshot", { format: "png" });
    await writeFile(process.env.PREVIEW_IMAGE, Buffer.from(screenshot.data, "base64"));
  }
  const doc = await command("DOM.getDocument");
  const input = await command("DOM.querySelector", { nodeId: doc.root.nodeId, selector: "input[type=file]" });
  await command("DOM.setFileInputFiles", { nodeId: input.nodeId, files: [file] });
  await waitFor(() => evaluate("document.querySelector('.upload-drop strong')?.textContent.includes('test.md')"), "file selection");
  await setInput("input[placeholder='默认使用文件名']", title);
  await evaluate("(() => { const s = document.querySelectorAll('.manager-fields select'); s[0].value='project'; s[0].dispatchEvent(new Event('change',{bubbles:true})); s[1].value='draft'; s[1].dispatchEvent(new Event('change',{bubbles:true})); })()");
  await evaluate("document.querySelector('.manager-form').requestSubmit()");
  await waitFor(() => evaluate("document.querySelector('.manager-notice')?.textContent.includes('已保存')"), "draft save");
  const docs = await (await adminFetch("/api/admin/documents")).json();
  slug = docs.find((item) => item.title === title)?.slug;
  if (!slug) throw new Error("Saved document not found");
  if ((await fetch(base + "/api/documents/" + slug)).status !== 404) throw new Error("Draft is public");
  await evaluate("Array.from(document.querySelectorAll('.manager-item')).find(x => x.textContent.includes(" + JSON.stringify(title) + ")).querySelectorAll('button')[1].click()");
  await waitFor(async () => (await fetch(base + "/api/documents/" + slug)).status === 200, "publish");
  const publicList = await (await fetch(base + "/projects")).text();
  if (!publicList.includes(title)) throw new Error("Published project missing from anonymous list");
  await command("Page.navigate", { url: base + "/projects/" + slug });
  await waitFor(() => evaluate("document.querySelector('.uploaded-body')?.textContent.includes('后台发布验证')"), "public project");
  await command("Page.navigate", { url: base + "/admin" });
  await waitFor(() => evaluate("Array.from(document.querySelectorAll('.manager-item')).some(x => x.textContent.includes(" + JSON.stringify(title) + "))"), "content list");
  await evaluate("window.confirm=()=>true; Array.from(document.querySelectorAll('.manager-item')).find(x => x.textContent.includes(" + JSON.stringify(title) + ")).querySelector('.delete-action').click()");
  await waitFor(async () => (await fetch(base + "/api/documents/" + slug)).status === 404, "delete");
  slug = undefined;
  await evaluate("document.querySelector('.admin-user button').click()");
  await waitFor(() => evaluate("Boolean(document.querySelector('.admin-login-card'))"), "logout");
  console.log("Browser login, draft, publish, public project, delete and logout OK");
} finally {
  if (cookie) {
    try {
      if (!slug) {
        const docs = await (await adminFetch("/api/admin/documents")).json();
        slug = docs.find((item) => item.title === title)?.slug;
      }
      if (slug) await adminFetch("/api/admin/documents/" + slug, "DELETE");
      await adminFetch("/api/admin/logout", "POST");
    } catch { console.error("Could not clean up test document:", title); }
  }
  socket?.close(); browser?.kill();
  const resolved = path.resolve(root);
  if (path.dirname(resolved) === path.resolve(tmpdir()) && path.basename(resolved).startsWith("product-notes-ui-test-")) {
    try { await rm(resolved, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 }); } catch { /* profile still closing */ }
  }
}
