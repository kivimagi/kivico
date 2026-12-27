import Link from "next/link";
import { site } from "@config/site";
import { getSessionUser } from "@/lib/auth";
import { isAdminActor } from "@/lib/owner-admin";
import { BrandMark } from "@/components/BrandMark";
import { LogoutButton } from "@/components/LogoutButton";

export async function SiteHeader() {
  const user = await getSessionUser();
  const showAdmin = await isAdminActor();
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand">
          <BrandMark className="brand-mark" />
          {site.brand}
        </Link>
        <nav className="nav">
          <Link href="/vectorize">Vectorize</Link>
          <Link href="/lunchvotes">LunchVotes</Link>
          <Link href="/#consulting">Consulting</Link>
          {showAdmin ? <Link href="/admin">Admin</Link> : null}
          {user ? (
            <>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/vectorize" className="btn">
                Start vectorizing
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
