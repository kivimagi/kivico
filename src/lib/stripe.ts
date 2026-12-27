import Stripe from "stripe";
import { site } from "@config/site";
import { randomBytes } from "node:crypto";

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function publishedApp(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

export function demoCheckoutAllowed(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    !publishedApp() &&
    !stripeConfigured()
  );
}

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new Error("Stripe is not configured.");
  }
  return new Stripe(key, { apiVersion: "2026-12-16.endive" });
}

export function integrationIdentifier(): string {
  const suffix = randomBytes(6)
    .toString("base64url")
    .replace(/[^a-zA-Z]/g, "x")
    .slice(0, 8)
    .padEnd(8, "k");
  return `kivico_vector_${suffix}`;
}

export async function createCheckoutSession(input: {
  jobId: string;
  userEmail: string;
  origin: string;
}): Promise<Stripe.Checkout.Session> {
  const stripe = getStripe();
  return stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: input.userEmail,
    success_url: `${input.origin}/vectorize?job=${encodeURIComponent(input.jobId)}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/vectorize?job=${encodeURIComponent(input.jobId)}&canceled=1`,
    client_reference_id: input.jobId,
    metadata: { jobId: input.jobId },
    integration_identifier: integrationIdentifier(),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: site.pricing.currency,
          unit_amount: site.pricing.perGraphicCents,
          product_data: {
            name: `${site.brand} instant vectorizing`,
            description: "One graphic: SVG, PDF, EPS, and high-res PNG",
          },
        },
      },
    ],
  });
}
