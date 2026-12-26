import Link from "next/link";
import { site } from "@config/site";
import { BeforeAfter } from "@/components/BeforeAfter";

export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <p className="eyebrow">{site.copy.heroEyebrow}</p>
            <h1>{site.copy.heroTitle}</h1>
            <p className="lede">{site.copy.heroBody}</p>
            <div className="hero-actions">
              <Link href="/signup" className="btn btn-accent">
                {site.copy.heroCta}
              </Link>
              <a href="#how" className="btn btn-ghost">
                {site.copy.heroSecondary}
              </a>
            </div>
            <div className="trust">
              {site.copy.trust.map((item) => (
                <article key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </article>
              ))}
            </div>
          </div>
          <BeforeAfter />
        </div>
        <svg className="motif" viewBox="0 0 200 200" aria-hidden="true">
          <path d="M20 160 C60 20, 140 20, 180 160" stroke="#141414" fill="none" />
          <circle cx="20" cy="160" r="5" fill="#e23b2f" />
          <circle cx="180" cy="160" r="5" fill="#e23b2f" />
          <rect x="96" y="28" width="8" height="8" fill="#1f5c57" />
        </svg>
      </section>

      <section className="section" id="how">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">Workflow</p>
            <h2>{site.copy.howTitle}</h2>
          </div>
          <div className="steps">
            {site.copy.howSteps.map((step) => (
              <article className="card" key={step.n}>
                <div className="step-n">{step.n}</div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="uses">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">Use cases</p>
            <h2>Ideal artwork and output formats</h2>
          </div>
          <div className="uses">
            {site.copy.uses.map((item) => (
              <article className="card" key={item}>
                <h3>{item}</h3>
              </article>
            ))}
          </div>
          <div className="chip-row">
            {site.copy.formats.map((format) => (
              <span className="chip" key={format}>
                {format}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="pricing">
        <div className="wrap price-grid">
          <div>
            <p className="eyebrow">Pricing</p>
            <h2>{site.copy.pricingTitle}</h2>
            <p className="lede">{site.copy.pricingBody}</p>
            <ul>
              {site.copy.pricingIncludes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="hero-actions">
              <Link href="/dashboard" className="btn btn-accent">
                Open the portal
              </Link>
            </div>
          </div>
          <article className="panel">
            <p className="eyebrow">Flat rate</p>
            <div className="price-amount">{site.pricing.label}</div>
            <p className="muted">{site.pricing.unit}. Instant unlock after payment.</p>
          </article>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="wrap faq">
          <div className="section-head">
            <p className="eyebrow">FAQ</p>
            <h2>{site.copy.faqTitle}</h2>
          </div>
          {site.copy.faqs.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="section" id="soon">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">Studio roadmap</p>
            <h2>{site.copy.comingSoonTitle}</h2>
            <p className="lede">{site.copy.comingSoonBody}</p>
          </div>
          <div className="soon">
            {site.copy.comingSoonItems.map((item) => (
              <article className="card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
