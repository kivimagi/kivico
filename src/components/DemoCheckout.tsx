"use client";

import Link from "next/link";
import { useState } from "react";
import { site, formatUsd } from "@config/site";

export function DemoCheckout({ jobId }: { jobId: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function pay() {
    setPending(true);
    setError("");
    const response = await fetch("/api/checkout/demo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Demo payment failed.");
      return;
    }
    window.location.href = `/vectorize?job=${encodeURIComponent(jobId)}`;
  }

  return (
    <div className="auth-card panel">
      <p className="eyebrow">Demo checkout</p>
      <h1 style={{ fontSize: "2.4rem" }}>Pay {formatUsd(site.pricing.perGraphicCents)}</h1>
      <p className="muted">
        Stripe is not configured yet, so this working demo checkout unlocks the same
        instant downloads a live payment would.
      </p>
      <p className="note">Job {jobId || "missing"}. No card is charged in demo mode.</p>
      {error ? <p className="note">{error}</p> : null}
      <div className="hero-actions">
        <button className="btn btn-accent" type="button" disabled={pending || !jobId} onClick={() => void pay()}>
          {pending ? "Unlocking…" : "Complete demo payment"}
        </button>
        <Link className="btn btn-ghost" href={`/vectorize?job=${encodeURIComponent(jobId)}&canceled=1`}>
          Cancel
        </Link>
      </div>
    </div>
  );
}
