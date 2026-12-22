import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "产品手记 — 产品规划与实践",
  description:
    "记录产品设计、复杂工作流与 AI 产品实践。通过项目案例和学习笔记，分享把问题转化为可用产品的过程。",
  openGraph: {
    title: "产品手记 — 产品规划与实践",
    description: "把复杂问题，做成好用的产品。",
    locale: "zh_CN",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
