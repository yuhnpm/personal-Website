import type { Metadata } from "next";
import { ContactSettings } from "../../../components/contact-settings";

export const metadata: Metadata = { title: "联系方式 — 产品手记" };
export default function ContactPage() {
  return <>
    <header className="admin-heading">
      <p className="mono-label">CONTACT SETTINGS</p><h1>联系方式<span>。</span></h1>
      <p className="admin-muted">设置网站底部公开展示的个人联系方式。</p>
    </header>
    <ContactSettings />
  </>;
}
