import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Portal } from "@/components/Portal";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return (
    <main className="portal-shell">
      <div className="wrap">
        <p className="eyebrow">Customer portal</p>
        <h1 style={{ fontSize: "3rem", marginBottom: 18 }}>Welcome, {user.name}</h1>
        <Portal />
      </div>
    </main>
  );
}
