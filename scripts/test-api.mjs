import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fixtures } from "./test-fixtures.mjs";

const root = await mkdtemp(path.join(tmpdir(), "product-notes-api-test-"));
const port = 42000 + Math.floor(Math.random() * 8000);
const origin = "http://127.0.0.1:3000";
const password = "7";
const env = { ...process.env, DATABASE_PATH: path.join(root, "test.sqlite"), API_PORT: String(port),
  API_HOST: "127.0.0.1", ADMIN_USERNAME: "testadmin", ADMIN_PASSWORD: password, FRONTEND_ORIGINS: origin };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let server;
function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { env, windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
    let error = "";
    child.stderr.on("data", (data) => { error += data; });
    child.on("error", reject);
    child.on("exit", (code) => code === 0 ? resolve() : reject(new Error(error || "Setup failed")));
  });
}
const base = "http://127.0.0.1:" + port;
let cookie = "";
async function request(route, { method = "GET", body, authenticated = true, trusted = true } = {}) {
  const headers = {};
  if (trusted && method !== "GET") headers.Origin = origin;
  if (authenticated && cookie) headers.Cookie = cookie;
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  return fetch(base + route, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
}
try {
  await run(["server/setup-admin.mjs", "--no-seed"]);
  server = spawn(process.execPath, ["server/index.mjs"], { env, windowsHide: true, stdio: "ignore" });
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try { ready = (await fetch(base + "/api/health")).ok; } catch { /* wait for service */ }
    if (ready) break;
    await sleep(100);
  }
  assert(ready, "API did not start");
  assert.equal((await request("/api/admin/documents")).status, 401);
  assert.equal((await request("/api/admin/contact")).status, 401);
  assert.equal((await request("/api/admin/contact", { method: "PUT", body: { email: "a@example.com" } })).status, 401);
  assert.equal((await request("/api/admin/login", { method: "POST", trusted: false, body: { username: "testadmin", password } })).status, 403);
  assert.equal((await request("/api/admin/login", { method: "POST", body: { username: "testadmin", password: "wrong" } })).status, 401);
  const login = await request("/api/admin/login", { method: "POST", body: { username: "testadmin", password } });
  assert.equal(login.status, 200);
  const setCookie = login.headers.get("set-cookie");
  assert(setCookie.includes("HttpOnly") && setCookie.includes("SameSite=Strict"));
  cookie = setCookie.split(";")[0];
  assert.equal((await request("/api/admin/session")).status, 200);
  const contact = { email: "test@example.com", wechat: "test-wechat", phone: "+86 12345678",
    linkLabel: "GitHub", linkUrl: "https://github.com/example" };
  assert.equal((await request("/api/admin/contact", { method: "PUT", body: contact, trusted: false })).status, 403);
  assert.equal((await request("/api/admin/contact", { method: "PUT", body: { ...contact, linkUrl: "javascript:alert(1)" } })).status, 400);
  assert.equal((await request("/api/admin/contact", { method: "PUT", body: { ...contact, email: "invalid" } })).status, 400);
  assert.equal((await request("/api/admin/contact", { method: "PUT", body: contact })).status, 200);
  const publicContact = await (await request("/api/contact")).json();
  assert.equal(publicContact.email, contact.email);
  assert.equal(publicContact.wechat, contact.wechat);
  assert.equal(publicContact.linkUrl, contact.linkUrl);
  assert.equal((await (await request("/api/admin/contact")).json()).phone, contact.phone);
  assert.equal((await request("/api/admin/contact", { method: "PUT", body: {} })).status, 200);
  assert.equal((await (await request("/api/contact")).json()).email, "");
  const slugs = [];
  for (const [format, bytes] of Object.entries(fixtures)) {
    const form = new FormData();
    form.set("file", new Blob([bytes]), "sample." + format);
    form.set("title", "Test " + format);
    form.set("kind", format === "xlsx" ? "project" : "article");
    form.set("tags", "测试,产品");
    form.set("status", format === "txt" ? "draft" : "published");
    const response = await request("/api/admin/documents", { method: "POST", body: form });
    const doc = await response.json();
    assert.equal(response.status, 201, format + ": " + JSON.stringify(doc));
    assert.deepEqual(doc.tags, ["测试", "产品"]);
    slugs.push(doc.slug);
    assert.equal((await request("/api/documents/" + doc.slug)).status, format === "txt" ? 404 : 200);
    if (format !== "txt") {
      const original = await request("/api/documents/" + doc.slug + "/file");
      assert.equal(original.status, 200);
      assert.equal((await original.arrayBuffer()).byteLength, doc.size);
    }
    console.log(format + " parsing and access OK");
  }
  const malicious = new FormData();
  malicious.set("title", "Sanitization");
  malicious.set("file", new Blob(["# Heading\n\n<script>alert(1)</script><img src=x onerror=alert(1)>"]), "test.md");
  const sanitized = await (await request("/api/admin/documents", { method: "POST", body: malicious })).json();
  assert(!sanitized.content.html.includes("onerror") && !sanitized.content.html.includes("<script"));
  slugs.push(sanitized.slug);
  const invalid = new FormData();
  invalid.set("title", "Invalid");
  invalid.set("file", new Blob(["not a pdf"]), "test.pdf");
  assert.equal((await request("/api/admin/documents", { method: "POST", body: invalid })).status, 422);
  const publish = new FormData();
  publish.set("status", "published");
  const draft = slugs[Object.keys(fixtures).indexOf("txt")];
  assert.equal((await request("/api/admin/documents/" + draft, { method: "PATCH", body: publish })).status, 200);
  assert.equal((await request("/api/documents/" + draft)).status, 200);
  const replacement = new FormData();
  replacement.set("file", new Blob(["Replacement text"]), "new.txt");
  assert.equal((await request("/api/admin/documents/" + draft, { method: "PATCH", body: replacement })).status, 200);
  assert.equal((await (await request("/api/documents/" + draft)).json()).content.text, "Replacement text");
  for (const slug of slugs) {
    assert.equal((await request("/api/admin/documents/" + slug, { method: "DELETE" })).status, 200);
    assert.equal((await request("/api/documents/" + slug)).status, 404);
  }
  const change = await request("/api/admin/password", { method: "POST", body: {
    currentPassword: password, newPassword: "8",
  } });
  assert.equal(change.status, 200);
  assert.equal((await request("/api/admin/session")).status, 401);
  const newLogin = await request("/api/admin/login", { method: "POST", body: { username: "testadmin", password: "8" } });
  assert.equal(newLogin.status, 200);
  cookie = newLogin.headers.get("set-cookie").split(";")[0];
  assert.equal((await request("/api/admin/logout", { method: "POST" })).status, 200);
  assert.equal((await request("/api/admin/session")).status, 401);
  for (let attempt = 0; attempt < 6; attempt++) {
    assert.equal((await request("/api/admin/login", { method: "POST", authenticated: false,
      body: { username: "testadmin", password: "wrong" } })).status, 401);
  }
  assert.equal((await request("/api/admin/login", { method: "POST", authenticated: false,
    body: { username: "testadmin", password: "8" } })).status, 200);
  await run(["scripts/backup-db.mjs"]);
  console.log("Authentication, CSRF, drafts, replacement, deletion and password rotation OK");
} finally {
  if (server && server.exitCode === null) {
    server.kill();
    await new Promise((resolve) => { server.once("exit", resolve); setTimeout(resolve, 3000).unref(); });
  }
  const resolved = path.resolve(root);
  if (path.dirname(resolved) === path.resolve(tmpdir()) && path.basename(resolved).startsWith("product-notes-api-test-"))
    await rm(resolved, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
