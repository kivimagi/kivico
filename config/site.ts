/**
 * Central KiviCo copy, pricing, and product limits.
 * Edit this file to update the public site, checkout, and portal.
 */
export const site = {
  brand: "KiviCo",
  domain: "kivimagi.com",
  publishedOrigin: "https://kivico.apps.grok.bot",
  tagline: "Practical tools and services from KiviCo.",
  supportEmail: "hello@kivimagi.com",

  hub: {
    eyebrow: "KiviCo · kivimagi.com",
    title: "Practical tools, ready when you are",
    body: "KiviCo is a hub of focused tools and services. Start with instant vectorizing for production artwork, or open LunchVotes when the crew needs to pick lunch.",
    comingSoon: "More KiviCo tools are on the way.",
    services: [
      {
        eyebrow: "Studio tool",
        title: "Vectorizing & Tracing Tool",
        body: "Convert raster logos and artwork into clean, scalable vector files (SVG, PDF, EPS, high-res PNG) in seconds, with instant outline preview and flat-rate pricing.",
        href: "/vectorize",
        cta: "Open the tracing tool",
      },
      {
        eyebrow: "Crew tool",
        title: "LunchVotes",
        body: "Fast, no-signup crew voting (Order Up) to pick where the team is eating for lunch.",
        href: "/lunchvotes",
        cta: "Open LunchVotes",
      },
    ],
  },

  consulting: {
    eyebrow: "KiviCo Consulting",
    title: "Hands-on help for real work",
    body: "Practical technical help for small businesses and teams that want to automate the work in front of them, without extra platforms or process bloat.",
    cta: "Get in touch",
    emailCta: "Email hello@kivimagi.com",
    inquireHref: "mailto:hello@kivimagi.com?subject=Consulting%20Inquiry",
    note: "Projects can be scoped as a quick fix or as ongoing consulting.",
    services: [
      {
        title: "AI Workflows & Automation",
        body: "Practical AI assistants, custom prompts and agents, and automated workflows wired into the tools you already use.",
      },
      {
        title: "AppleScript & Mac Automation",
        body: "Desktop and production scripting for macOS, file pipelines, print and prepress automation, and repetitive Mac tasks.",
      },
      {
        title: "E-Commerce & Storefront Ops",
        body: "Storefront optimization, shipping and fulfillment integrations, pricing automation, and API connections.",
      },
      {
        title: "Custom Tools & Integrations",
        body: "Focused internal web apps, calculators, and glue code built around how your business actually runs.",
      },
    ],
  },

  pricing: {
    perGraphicCents: 900,
    currency: "usd",
    label: "$9",
    unit: "per graphic",
  },

  limits: {
    maxUploadBytes: 8 * 1024 * 1024,
    maxTraceEdge: 1400,
    maxPngEdge: 2400,
    acceptedMime: ["image/png", "image/jpeg", "image/webp", "image/gif"] as const,
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".gif"] as const,
    minPasswordLength: 8,
    sessionDays: 30,
  },

  copy: {
    heroEyebrow: "KiviCo Vectorizing Software",
    heroTitle: "Instant Vectorizing — $9 Per Graphic",
    heroBody:
      "Upload a PNG, JPG, WEBP, or GIF. KiviCo traces real vector paths on the server and delivers print-ready SVG, PDF, EPS, and a high-res transparent PNG in seconds.",
    heroCta: "Vectorize a graphic",
    heroSecondary: "See how it works",
    trust: [
      { title: "Instant delivery", body: "Pay once and download immediately. No 24-hour queue." },
      { title: "$9 flat rate", body: "One price per graphic. No complexity tiers or rush fees." },
      { title: "Real vector paths", body: "Server-side tracing, not a raster image wrapped in SVG." },
    ],
    howTitle: "How it works",
    howSteps: [
      {
        n: "01",
        title: "Upload your raster",
        body: "Drop in a logo, sketch, scan, or low-res graphic and choose color, detail, and background settings.",
      },
      {
        n: "02",
        title: "Preview the traced paths",
        body: "KiviCo redraws the artwork as vector paths and shows a locked original-versus-vector comparison.",
      },
      {
        n: "03",
        title: "Pay $9 and download",
        body: "Unlock SVG, PDF, EPS, and high-res transparent PNG. Re-download any past graphic from the tracing tool.",
      },
    ],
    usesTitle: "Built for production artwork",
    uses: [
      "Logos and brand marks",
      "Hand sketches and line art",
      "Low-resolution scans",
      "Screen printing separations",
      "Vinyl cutting and plotters",
      "Signs, buttons, and stickers",
      "Embroidery reference art",
      "Laser engraving and promo products",
    ],
    formats: ["SVG", "PDF", "EPS", "PNG"],
    pricingTitle: "Flat-rate instant vectorizing",
    pricingBody:
      "Every graphic is $9. Standard and rush are the same thing here: fulfillment is instant after payment.",
    pricingIncludes: [
      "Real vector redraw with editable paths",
      "SVG, PDF, EPS, and high-res transparent PNG",
      "Full color, limited color, or black and white",
      "Optional background removal",
      "Order history with re-download anytime",
    ],
    faqTitle: "FAQ",
    faqs: [
      {
        q: "Which files can I upload?",
        a: "PNG, JPG, WEBP, and GIF up to 8 MB. Transparent PNGs work well when you want a clean cutout.",
      },
      {
        q: "How fast is delivery?",
        a: "Tracing starts as soon as you upload. After the $9 payment, downloads unlock immediately in the tracing tool.",
      },
      {
        q: "Are the files real vectors?",
        a: "Yes. KiviCo runs VTracer path tracing on the server and writes SVG path elements, then builds PDF, EPS, and PNG from those paths.",
      },
      {
        q: "Can I match colors or limit the palette?",
        a: "Choose Full Color, Limited Colors, or Black & White, then set the color count and smoothness before tracing.",
      },
      {
        q: "Do you offer revisions?",
        a: "Re-trace the same artwork with different settings before you pay. After payment, start a new $9 job if you want another treatment.",
      },
      {
        q: "What about bulk orders?",
        a: "Vectorize one graphic at a time in the tracing tool. Each finished file stays in your order history for re-download.",
      },
    ],
    comingSoonTitle: "More KiviCo services coming soon",
    comingSoonBody:
      "Vectorizing and LunchVotes are live. Color cleanup, cut-file prep, and production templates are next.",
    comingSoonItems: [
      { title: "Color cleanup", body: "Palette lock and spot-color prep for print." },
      { title: "Cut-file prep", body: "Weed-ready vinyl and plotter paths." },
      { title: "Production kits", body: "Sized exports for shops and promo vendors." },
    ],
    footerNote: "KiviCo · kivimagi.com · Practical tools and services",
  },
} as const;

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}
