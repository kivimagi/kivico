import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { site } from "@config/site";
import { Portal } from "@/components/Portal";
import { VectorizeMarketing } from "@/components/VectorizeMarketing";
import { getSessionUser } from "@/lib/auth";
import {
  hasVectorizeQuery,
  type SearchParamRecord,
} from "@/lib/vectorize-routes";

export const metadata: Metadata = {
  title: `${site.brand} · Instant Vectorizing`,
  description: site.copy.heroBody,
};

export default async function VectorizePage({
  searchParams,
}: {
  searchParams: Promise<SearchParamRecord>;
}) {
  const user = await getSessionUser();
  const params = await searchParams;

  if (user) {
    return (
      <main className="portal-shell">
        <div className="wrap">
          <p className="eyebrow">Vectorizing & tracing</p>
          <h1 style={{ fontSize: "3rem", marginBottom: 18 }}>Welcome, {user.name}</h1>
          <Portal />
        </div>
      </main>
    );
  }

  if (hasVectorizeQuery(params)) {
    redirect("/login");
  }

  return <VectorizeMarketing />;
}
