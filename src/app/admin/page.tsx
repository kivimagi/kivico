import { redirect } from "next/navigation";
import { AdminBoard } from "@/components/AdminBoard";
import { getSessionUser } from "@/lib/auth";
import { isAdminActor } from "@/lib/owner-admin";

export default async function AdminPage() {
  if (!(await isAdminActor())) {
    const user = await getSessionUser();
    redirect(user ? "/dashboard" : "/login");
  }
  return (
    <main className="portal-shell">
      <div className="wrap">
        <p className="eyebrow">Owner</p>
        <h1 style={{ fontSize: "3rem" }}>Admin overview</h1>
        <p className="lede">
          Customers, orders, revenue, and generated vector jobs. Open a job to
          inspect original vs vector paths, switch outline view modes, and download
          production files.
        </p>
        <AdminBoard />
      </div>
    </main>
  );
}
