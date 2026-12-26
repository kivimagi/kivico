import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DemoCheckout } from "@/components/DemoCheckout";
import { demoCheckoutAllowed } from "@/lib/stripe";

export default async function DemoCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ job?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!demoCheckoutAllowed()) redirect("/dashboard");
  const { job } = await searchParams;
  return (
    <main className="auth-shell">
      <div className="wrap">
        <DemoCheckout jobId={job ?? ""} />
      </div>
    </main>
  );
}
