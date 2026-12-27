import Link from "next/link";
import { site } from "@config/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          {site.copy.footerNote}
          {" · "}
          <Link href="/vectorize">Vectorize</Link>
          {" · "}
          <Link href="/lunchvotes">LunchVotes</Link>
          {" · "}
          <Link href="/#consulting">Consulting</Link>
        </p>
        <p>{site.supportEmail}</p>
      </div>
    </footer>
  );
}
