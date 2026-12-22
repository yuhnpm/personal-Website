import type { Metadata } from "next";
import { AdminLogin } from "../../components/admin-auth";

export const metadata: Metadata = { title: "后台登录 — 产品手记", robots: { index: false, follow: false } };
export default function LoginPage() { return <AdminLogin />; }
