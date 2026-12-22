import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "../../components/admin-auth";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
