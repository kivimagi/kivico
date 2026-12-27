import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import {
  hasVectorizeQuery,
  jobVectorizePath,
  vectorizeHrefFromSearchParams,
} from "./vectorize-routes.ts";

const root = path.join(process.cwd());

describe("KiviCo hub landing", () => {
  it("renders links to the vectorizing tool and LunchVotes", async () => {
    const landing = await readFile(path.join(root, "src/app/page.tsx"), "utf8");
    const site = await readFile(path.join(root, "config/site.ts"), "utf8");
    assert.match(landing, /site\.hub\.services/);
    assert.match(site, /href: "\/vectorize"/);
    assert.match(site, /href: "\/lunchvotes"/);
    assert.match(site, /Vectorizing & Tracing Tool/);
    assert.match(site, /LunchVotes/);
  });

  it("renders the Consulting section, service areas, and contact link", async () => {
    const landing = await readFile(path.join(root, "src/app/page.tsx"), "utf8");
    const site = await readFile(path.join(root, "config/site.ts"), "utf8");
    const header = await readFile(
      path.join(root, "src/components/SiteHeader.tsx"),
      "utf8",
    );
    const footer = await readFile(
      path.join(root, "src/components/SiteFooter.tsx"),
      "utf8",
    );

    assert.match(landing, /id="consulting"/);
    assert.match(landing, /site\.consulting/);
    assert.match(site, /AI Workflows & Automation/);
    assert.match(site, /AppleScript & Mac Automation/);
    assert.match(site, /E-Commerce & Storefront Ops/);
    assert.match(site, /Custom Tools & Integrations/);
    assert.match(
      site,
      /mailto:hello@kivimagi\.com\?subject=Consulting%20Inquiry/,
    );
    assert.match(header, /href="\/#consulting"/);
    assert.match(footer, /href="\/#consulting"/);
  });
});

describe("vectorize route", () => {
  it("renders the tracing tool for signed-in customers and marketing otherwise", async () => {
    const page = await readFile(path.join(root, "src/app/vectorize/page.tsx"), "utf8");
    assert.match(page, /Portal/);
    assert.match(page, /VectorizeMarketing/);
    assert.match(page, /getSessionUser/);
  });

  it("keeps the public vectorizing marketing page on \/vectorize", async () => {
    const marketing = await readFile(
      path.join(root, "src/components/VectorizeMarketing.tsx"),
      "utf8",
    );
    assert.match(marketing, /site\.copy\.heroTitle/);
    assert.match(marketing, /id="how"/);
    assert.match(marketing, /id="pricing"/);
  });
});

describe("vectorizer query redirects", () => {
  it("detects checkout and job query params used by the tracing tool", () => {
    assert.equal(hasVectorizeQuery({}), false);
    assert.equal(hasVectorizeQuery({ job: "job_123" }), true);
    assert.equal(hasVectorizeQuery({ session_id: "cs_test" }), true);
    assert.equal(hasVectorizeQuery({ checkout: "success" }), true);
    assert.equal(hasVectorizeQuery({ canceled: "1" }), true);
    assert.equal(hasVectorizeQuery({ utm_source: "newsletter" }), false);
  });

  it("preserves the query string when sending \/ to \/vectorize", () => {
    assert.equal(
      vectorizeHrefFromSearchParams({
        job: "job_123",
        session_id: "cs_test_456",
      }),
      "/vectorize?job=job_123&session_id=cs_test_456",
    );
    assert.equal(
      vectorizeHrefFromSearchParams({ canceled: "1" }),
      "/vectorize?canceled=1",
    );
    assert.equal(jobVectorizePath("job_123"), "/vectorize?job=job_123");
  });

  it("redirects the home page when vectorizer query params are present", async () => {
    const landing = await readFile(path.join(root, "src/app/page.tsx"), "utf8");
    assert.match(landing, /hasVectorizeQuery/);
    assert.match(landing, /vectorizeHrefFromSearchParams/);
    assert.match(landing, /redirect\(/);
  });
});
