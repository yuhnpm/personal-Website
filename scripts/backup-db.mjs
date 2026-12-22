import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { config } from "../server/config.mjs";

if (!existsSync(config.database)) throw new Error("数据库不存在，请先初始化管理员。");
const directory = path.join(path.dirname(config.database), "backups");
mkdirSync(directory, { recursive: true, mode: 0o700 });
const filename = "portfolio-" + new Date().toISOString().replace(/[:.]/g, "-") + ".sqlite";
const destination = path.join(directory, filename);
const db = new DatabaseSync(config.database);
try {
  db.exec("PRAGMA busy_timeout=5000");
  db.prepare("VACUUM INTO ?").run(destination);
  console.log("数据库备份已保存：" + destination);
} finally { db.close(); }
