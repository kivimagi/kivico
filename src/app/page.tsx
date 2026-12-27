import Link from "next/link";
import { redirect } from "next/navigation";
import { site } from "@config/site";
import {
  hasVectorizeQuery,
  vectorizeHrefFromSearchParams,
  type SearchParamRecord,
} from "@/lib/vectorize-routes";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParamRecord>;
}) {
  const params = await searchParams;
  if (hasVectorizeQuery(params)) {
    redirect(vectorizeHrefFromSearchParams(params));
  }

  return (
    <main>
      <section className="hero hub-hero">
        <div className="wrap">
          <p className="eyebrow">{site.hub.eyebrow}</p>
          <h1>{site.hub.title}</h1>
          <p className="lede">{site.hub.body}</p>
          <div className="service-grid">
            {site.hub.services.map((service) => (
              <article className="service-card" key={service.href}>
                <p className="eyebrow">{service.eyebrow}</p>
                <h2>{service.title}</h2>
                <p>{service.body}</p>
                <div className="hero-actions">
                  <Link href={service.href} className="btn btn-accent">
                    {service.cta}
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <p className="hub-soon">{site.hub.comingSoon}</p>
        </div>
      </section>

      <section className="section consulting-section" id="consulting">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">{site.consulting.eyebrow}</p>
            <h2>{site.consulting.title}</h2>
            <p className="lede">{site.consulting.body}</p>
          </div>
          <div className="consulting-grid">
            {site.consulting.services.map((service) => (
              <article className="consulting-card" key={service.title}>
                <h3>{service.title}</h3>
                <p>{service.body}</p>
              </article>
            ))}
          </div>
          <div className="hero-actions consulting-cta">
            <a href={site.consulting.inquireHref} className="btn btn-accent">
              {site.consulting.cta}
            </a>
            <a href={site.consulting.inquireHref} className="btn btn-ghost">
              {site.consulting.emailCta}
            </a>
          </div>
          <p className="consulting-note">{site.consulting.note}</p>
        </div>
      </section>
    </main>
  );
}
