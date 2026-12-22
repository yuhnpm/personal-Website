import type { Metadata } from "next";
import { PasswordForm } from "../../../components/admin-auth";

export const metadata: Metadata = { title: "账号安全 — 产品手记" };
export default function AccountPage() {
  return <>
    <header className="admin-heading"><p className="mono-label">ACCOUNT SECURITY</p><h1>账号安全<span>。</span></h1>
      <p className="admin-muted">管理当前管理员的登录密码。</p></header>
    <PasswordForm />
  </>;
}
