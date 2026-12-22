import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { db, transaction } from "./database.mjs";
import { config } from "./config.mjs";

const derive = promisify(scrypt);
const params = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const hashToken = (value) => createHash("sha256").update(value).digest("hex");
export function validPassword(password) {
  return typeof password === "string" && password.length > 0;
}
export async function hashPassword(password) {
  if (!validPassword(password)) throw new Error("密码不能为空。");
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64, params);
  return ["scrypt", salt, key.toString("hex")].join("$");
}
export async function verifyPassword(password, stored) {
  const parts = typeof stored === "string" ? stored.split("$") : [];
  const valid = parts.length === 3 && parts[0] === "scrypt" && /^[a-f0-9]{32}$/.test(parts[1]) && /^[a-f0-9]{128}$/.test(parts[2]);
  const salt = valid ? parts[1] : "00000000000000000000000000000000";
  const expected = valid ? Buffer.from(parts[2], "hex") : Buffer.alloc(64);
  const actual = await derive(typeof password === "string" ? password : "", salt, 64, params);
  return timingSafeEqual(actual, expected) && valid && validPassword(password);
}
export function currentAdmin(req) {
  const cookie = (req.headers.cookie || "").split(";").map((part) => part.trim()).find((part) => part.startsWith("pn_session="));
  const token = cookie?.slice("pn_session=".length);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
  return db.prepare(
    "SELECT a.id,a.username FROM sessions s JOIN admins a ON a.id=s.admin_id WHERE s.token_hash=? AND s.expires_at>?"
  ).get(hashToken(token), Date.now());
}
export function sessionCookie(token, maxAge) {
  return "pn_session=" + token + "; Path=/api; HttpOnly; SameSite=Strict; Max-Age=" + maxAge +
    (config.secureCookie ? "; Secure" : "");
}
export function createSession(adminId) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  transaction(() => {
    db.prepare("DELETE FROM sessions WHERE expires_at<=?").run(now);
    db.prepare("INSERT INTO sessions(token_hash,admin_id,created_at,expires_at) VALUES (?,?,?,?)")
      .run(hashToken(token), adminId, now, now + config.sessionMs);
  });
  return sessionCookie(token, Math.floor(config.sessionMs / 1000));
}
export function endSession(req) {
  const cookie = (req.headers.cookie || "").split(";").map((part) => part.trim()).find((part) => part.startsWith("pn_session="));
  if (cookie) db.prepare("DELETE FROM sessions WHERE token_hash=?").run(hashToken(cookie.slice("pn_session=".length)));
  return sessionCookie("", 0);
}
