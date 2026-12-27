import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminBoard } from "@/components/AdminBoard";
import { getSessionUser } from "@/lib/auth";
import { isAdminActor } from "@/lib/owner-admin";

export default async function AdminPage() {
  if (!(await isAdminActor())) {
    const user = await getSessionUser();
    redirect(user ? "/vectorize" : "/login");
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
        <div className="hero-actions" style={{ marginBottom: 22 }}>
          <Link href="/vectorize" className="btn btn-accent">
            New trace
          </Link>
        </div>
        <AdminBoard />
      </div>
    </main>
  );
}
