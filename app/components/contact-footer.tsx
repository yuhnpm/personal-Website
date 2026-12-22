"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";
import type { ContactInfo } from "../lib/contact-types";

export function ContactFooter({ initialContact }: { initialContact: ContactInfo }) {
  const [contact, setContact] = useState(initialContact);
  const [copyStatus, setCopyStatus] = useState("");
  useEffect(() => {
    const refresh = () => {
      void apiRequest<ContactInfo>("/api/contact").then(setContact).catch(() => {});
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("site-contact-changed", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("site-contact-changed", refresh);
    };
  }, []);
  async function copyWechat() {
    try { await navigator.clipboard.writeText(contact.wechat); setCopyStatus("微信号已复制"); }
    catch { setCopyStatus("复制失败，请手动选择微信号复制。"); }
  }
  const hasContact = Boolean(contact.email || contact.wechat || contact.phone || contact.linkUrl);
  return (
    <footer className="site-footer">
      <div className="footer-inner page-shell">
        <div className="footer-contact-heading"><p className="mono-label">CONTACT</p><h2>联系我</h2></div>
        <div className="footer-contacts">
          {contact.email && <div className="footer-contact-item"><span>邮箱</span><a href={"mailto:" + encodeURIComponent(contact.email).replace("%40", "@")}>{contact.email}</a></div>}
          {contact.wechat && <div className="footer-contact-item"><span>微信</span><strong>{contact.wechat}</strong>
            <button type="button" onClick={() => void copyWechat()} aria-label="复制微信号">{copyStatus === "微信号已复制" ? "已复制" : "复制"}</button></div>}
          {contact.phone && <div className="footer-contact-item"><span>电话</span>
            <a href={"tel:" + contact.phone.replace(/[^\d+]/g, "")}>{contact.phone}</a></div>}
          {contact.linkUrl && <div className="footer-contact-item"><span>链接</span>
            <a href={contact.linkUrl} target="_blank" rel="noopener noreferrer">{contact.linkLabel || "个人链接"} ↗</a></div>}
          {!hasContact && <p className="footer-contact-empty">联系方式暂未公开</p>}
          {copyStatus.includes("失败") && <span className="footer-copy-message" role="status">{copyStatus}</span>}
        </div>
      </div>
    </footer>
  );
}
