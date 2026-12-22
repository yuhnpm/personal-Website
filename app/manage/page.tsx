import { redirect } from "next/navigation";

export default async function ManagePage({ searchParams }: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  const { type } = await searchParams;
  redirect(type === "project" ? "/admin?type=project" : "/admin");
}
