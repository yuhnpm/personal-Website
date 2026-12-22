"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ApiError, apiRequest } from "../lib/api";
import { ArrowIcon } from "./site-chrome";

export function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      await apiRequest("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }) });
      router.replace("/admin"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "登录失败。"); }
    finally { setBusy(false); }
  }
  return (
    <main className="admin-login-page" id="main-content">
      <div className="admin-login-card">
        <Link className="admin-brand" href="/"><span className="brand-mark" aria-hidden="true" />产品手记</Link>
        <p className="mono-label">ADMIN CONSOLE</p>
        <h1>后台登录<span>。</span></h1>
        <p className="admin-muted">使用管理员账号进入内容管理系统。</p>
        <form className="admin-auth-form" onSubmit={submit}>
          <label>账号<input autoComplete="username" value={username} required
            onChange={(event) => setUsername(event.target.value)} /></label>
          <div className="password-field">
            <label htmlFor="admin-login-password">密码</label>
            <div className="password-input-wrap">
              <input id="admin-login-password" type={showPassword ? "text" : "password"} autoComplete="current-password"
                autoCapitalize="none" spellCheck={false} value={password} required
                onChange={(event) => setPassword(event.target.value)} />
              <button type="button" aria-controls="admin-login-password" aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}>
                {showPassword ? "隐藏密码" : "显示密码"}
              </button>
            </div>
          </div>
          {error && <p className="manager-error" role="alert">{error}</p>}
          <button className="button button-primary" disabled={busy} type="submit">{busy ? "正在登录" : "登录后台"} <ArrowIcon /></button>
        </form>
        <Link className="admin-return" href="/">返回网站首页</Link>
      </div>
    </main>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void apiRequest<{ username: string }>("/api/admin/session").then((result) => {
      if (!cancelled) { setUsername(result.username); setChecked(true); }
    }).catch((cause: unknown) => {
      if (cancelled) return;
      if (cause instanceof ApiError && cause.status === 401) router.replace("/admin/login");
      else { setError("无法连接内容服务，请检查服务是否已启动。"); setChecked(true); }
    });
    return () => { cancelled = true; };
  }, [router]);
  async function logout() {
    try {
      await apiRequest("/api/admin/logout", { method: "POST" });
      router.replace("/admin/login"); router.refresh();
    } catch { setError("退出失败，请重试。"); }
  }
  if (!checked || !username) return (
    <main className="admin-gate" id="main-content">
      {error ? <><p role="alert">{error}</p><button type="button" className="text-reset" onClick={() => window.location.reload()}>重新连接</button></>
        : <p role="status">正在验证登录状态…</p>}
    </main>
  );
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/admin"><span className="brand-mark" aria-hidden="true" />产品手记</Link>
        <p className="mono-label">ADMIN CONSOLE</p>
        <nav aria-label="后台导航">
          <Link href="/admin" aria-current={pathname === "/admin" ? "page" : undefined}>内容管理</Link>
          <Link href="/admin/contact" aria-current={pathname === "/admin/contact" ? "page" : undefined}>联系方式</Link>
          <Link href="/admin/account" aria-current={pathname === "/admin/account" ? "page" : undefined}>账号安全</Link>
          <Link href="/">访问网站 <ArrowIcon diagonal /></Link>
        </nav>
        <div className="admin-user"><span>当前账号</span><strong>{username}</strong>
          <button type="button" onClick={() => void logout()}>退出登录</button></div>
        {error && <p className="manager-error" role="alert">{error}</p>}
      </aside>
      <main className="admin-main" id="main-content">{children}</main>
    </div>
  );
}

export function PasswordForm() {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (next !== confirm) { setError("两次输入的新密码不一致。"); return; }
    setBusy(true); setError("");
    try {
      await apiRequest("/api/admin/password", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }) });
      router.replace("/admin/login"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "修改失败。"); }
    finally { setBusy(false); }
  }
  return <form className="admin-auth-form password-form" onSubmit={submit}>
    <label>当前密码<input type="password" autoComplete="current-password" value={current} required
      onChange={(event) => setCurrent(event.target.value)} /></label>
    <label>新密码<input type="password" autoComplete="new-password" value={next} required
      onChange={(event) => setNext(event.target.value)} /></label>
    <label>确认新密码<input type="password" autoComplete="new-password" value={confirm} required
      onChange={(event) => setConfirm(event.target.value)} /></label>
    <p className="admin-muted">修改后所有登录会话失效。建议使用较长的独立密码。</p>
    {error && <p className="manager-error" role="alert">{error}</p>}
    <button className="button button-primary" disabled={busy} type="submit">{busy ? "正在修改" : "修改密码"}</button>
  </form>;
}
