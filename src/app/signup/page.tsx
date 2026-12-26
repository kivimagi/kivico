import { AuthForm } from "@/components/AuthForm";
import { localDemoEnabled } from "@/lib/auth";
import { googleConfigured, googleNotice } from "@/lib/google-auth";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ google?: string }>;
}) {
  const params = await searchParams;
  return (
    <main className="auth-shell">
      <div className="wrap">
        <AuthForm
          mode="signup"
          showDemo={localDemoEnabled()}
          googleEnabled={googleConfigured()}
          googleNotice={googleNotice(params.google)}
        />
      </div>
    </main>
  );
}
