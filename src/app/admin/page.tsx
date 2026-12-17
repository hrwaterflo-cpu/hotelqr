import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requireAdminSession();
  if (!session) {
    redirect("/login");
  }

  return <AdminDashboardClient adminUsername={session.username} />;
}
