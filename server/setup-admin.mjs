import { randomBytes } from "node:crypto";
import { writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { db, transaction } from "./database.mjs";
import { config } from "./config.mjs";
import { hashPassword, validPassword } from "./auth.mjs";
import { seedExamples } from "./seed.mjs";

const reset = process.argv.includes("--reset");
const username = (process.env.ADMIN_USERNAME || "admin").trim();
if (!/^[a-zA-Z0-9_-]{3,32}$/.test(username)) throw new Error("账号须为 3 至 32 位字母、数字、下划线或连字符。");
const existing = db.prepare("SELECT id FROM admins WHERE username=?").get(username);
if (existing && !reset) {
  console.log("账号 " + username + " 已存在，未修改密码。");
  if (!process.argv.includes("--no-seed")) await seedExamples(existing.id);
  db.close();
  process.exit(0);
}
if (reset && !existing) throw new Error("账号不存在，请先运行 admin:setup。");
const supplied = process.env.ADMIN_PASSWORD;
const password = supplied || randomBytes(24).toString("base64url");
if (!validPassword(password)) throw new Error("密码不能为空。");
const hash = await hashPassword(password);
const credentialFile = path.join(path.dirname(config.database), reset ? "admin-reset-" + Date.now() + ".txt" : "initial-admin.txt");
if (!supplied) writeFileSync(credentialFile, "账号：" + username + "\n密码：" + password + "\n", { flag: "wx", mode: 0o600 });
let adminId;
try {
  adminId = transaction(() => {
    const now = new Date().toISOString();
    if (reset) {
      db.prepare("UPDATE admins SET password_hash=?,updated_at=? WHERE id=?").run(hash, now, existing.id);
      db.prepare("DELETE FROM sessions WHERE admin_id=?").run(existing.id);
      return existing.id;
    }
    return Number(db.prepare("INSERT INTO admins(username,password_hash,created_at,updated_at) VALUES (?,?,?,?)")
      .run(username, hash, now, now).lastInsertRowid);
  });
} catch (error) {
  if (!supplied) unlinkSync(credentialFile);
  throw error;
}
console.log((reset ? "密码已重置：" : "管理员已创建：") + username);
if (!supplied) console.log("一次性凭据已写入 " + credentialFile + "，请登录后修改密码并删除该文件。");
if (!reset && !process.argv.includes("--no-seed")) {
  await seedExamples(adminId);
  console.log("示例文章和项目已初始化。");
}
db.close();
