"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiError, apiRequest } from "../lib/api";
import { emptyContact, type ContactInfo } from "../lib/contact-types";

export function ContactSettings() {
  const router = useRouter();
  const [contact, setContact] = useState<ContactInfo>(emptyContact);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let cancelled = false;
    void apiRequest<ContactInfo>("/api/admin/contact").then((data) => {
      if (!cancelled) { setContact(data); setLoaded(true); }
    }).catch((cause: unknown) => {
      if (cancelled) return;
      if (cause instanceof ApiError && cause.status === 401) router.replace("/admin/login");
      else setError("无法读取联系方式，请检查内容服务。");
    });
    return () => { cancelled = true; };
  }, [router]);
  function change(field: keyof ContactInfo, value: string) {
    setContact((previous) => ({ ...previous, [field]: value }));
    setNotice(""); setError("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const saved = await apiRequest<ContactInfo>("/api/admin/contact", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(contact),
      });
      setContact(saved);
      setNotice("联系方式已保存并更新到网站底部。");
      window.dispatchEvent(new Event("site-contact-changed"));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "保存失败，请重试。"); }
    finally { setBusy(false); }
  }
  if (!loaded) return <p className={error ? "manager-error" : "admin-muted"} role="status">{error || "正在读取联系方式…"}</p>;
  return (
    <form className="admin-auth-form contact-settings-form" onSubmit={submit}>
      <p className="admin-muted">填写后将公开显示。留空的项目会自动隐藏。</p>
      <label>邮箱<input type="email" value={contact.email} maxLength={254} placeholder="name@example.com"
        onChange={(event) => change("email", event.target.value)} /></label>
      <label>微信号<input value={contact.wechat} maxLength={80} placeholder="填写微信号"
        onChange={(event) => change("wechat", event.target.value)} /></label>
      <label>电话<input type="tel" value={contact.phone} maxLength={40} placeholder="填写联系电话"
        onChange={(event) => change("phone", event.target.value)} /></label>
      <label>链接名称<input value={contact.linkLabel} maxLength={32} placeholder="例如 GitHub"
        onChange={(event) => change("linkLabel", event.target.value)} /></label>
      <label>个人链接<input type="url" value={contact.linkUrl} maxLength={300} placeholder="https://"
        onChange={(event) => change("linkUrl", event.target.value)} /></label>
      {error && <p className="manager-error" role="alert">{error}</p>}
      {notice && <p className="manager-notice" role="status">{notice}</p>}
      <button className="button button-primary" disabled={busy} type="submit">{busy ? "正在保存" : "保存联系方式"}</button>
    </form>
  );
}
