import { db } from "./database.mjs";

export function getContact() {
  const row = db.prepare("SELECT email,wechat,phone,link_label,link_url,updated_at FROM site_contact WHERE id=1").get();
  return {
    email: row?.email || "", wechat: row?.wechat || "", phone: row?.phone || "",
    linkLabel: row?.link_label || "", linkUrl: row?.link_url || "", updatedAt: row?.updated_at || "",
  };
}

export function validateContact(input) {
  const result = {};
  for (const [field, max] of Object.entries({ email: 254, wechat: 80, phone: 40, linkLabel: 32, linkUrl: 300 })) {
    const value = input[field] ?? "";
    if (typeof value !== "string" || value.length > max || /[\x00-\x1f\x7f]/.test(value))
      throw new Error("联系方式字段格式无效或内容过长。");
    result[field] = value.trim();
  }
  if (result.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email)) throw new Error("请填写有效的邮箱地址。");
  if (result.phone && (!/^[+\d()\s-]+$/.test(result.phone) || (result.phone.match(/\d/g) || []).length < 3))
    throw new Error("请填写有效的电话号码。");
  if (result.linkUrl) {
    let url;
    try { url = new URL(result.linkUrl); } catch { throw new Error("个人链接地址无效。"); }
    if (url.protocol !== "https:" || url.username || url.password) throw new Error("个人链接须使用有效的 HTTPS 地址。");
    result.linkUrl = url.href;
    result.linkLabel ||= "个人链接";
  } else {
    result.linkLabel = "";
  }
  return result;
}

export function saveContact(contact) {
  db.prepare(
    "INSERT INTO site_contact(id,email,wechat,phone,link_label,link_url,updated_at) VALUES (1,?,?,?,?,?,?) " +
    "ON CONFLICT(id) DO UPDATE SET email=excluded.email,wechat=excluded.wechat,phone=excluded.phone," +
    "link_label=excluded.link_label,link_url=excluded.link_url,updated_at=excluded.updated_at"
  ).run(contact.email, contact.wechat, contact.phone, contact.linkLabel, contact.linkUrl, new Date().toISOString());
  return getContact();
}
