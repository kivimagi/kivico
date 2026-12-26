"use client";

import { useEffect, useMemo, useState } from "react";
import { site, formatUsd } from "@config/site";

type Job = {
  id: string;
  originalFilename: string;
  status: "preview" | "paid" | "failed";
  pathCount: number;
  amountCents: number;
  locked: boolean;
  createdAt: string;
  settings: {
    colorMode: string;
    colorCount: number;
    detail: number;
    removeBackground: boolean;
  };
};

export function Portal() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [active, setActive] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [drag, setDrag] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : ""),
    [file],
  );
  const [colorMode, setColorMode] = useState("full");
  const [colorCount, setColorCount] = useState(16);
  const [detail, setDetail] = useState(2);
  const [removeBackground, setRemoveBackground] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [svgMarkup, setSvgMarkup] = useState("");
  const [demoCheckout, setDemoCheckout] = useState(false);
  const [stripeReady, setStripeReady] = useState(false);

  const selectedName = file?.name ?? "No file selected";

  useEffect(() => {
    void refresh();
    const params = new URLSearchParams(window.location.search);
    const jobId = params.get("job");
    const sessionId = params.get("session_id");
    if (jobId && sessionId) {
      void fetch("/api/checkout/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId, sessionId }),
      }).then(() => refresh(jobId));
    } else if (jobId) {
      void refresh(jobId);
    }
  }, []);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    if (!active) return;
    const kind = active.locked ? "preview_svg" : "svg";
    let cancelled = false;
    void fetch(`/api/jobs/${active.id}/file/${kind}`)
      .then((response) => (response.ok ? response.text() : ""))
      .then((markup) => {
        if (!cancelled) setSvgMarkup(markup);
      });
    return () => {
      cancelled = true;
    };
  }, [active]);

  async function refresh(selectId?: string) {
    const me = await fetch("/api/auth/me");
    if (me.status === 401 || !(await me.clone().json()).user) {
      window.location.href = "/login";
      return;
    }
    const meData = (await me.json()) as {
      demoCheckout: boolean;
      stripeConfigured: boolean;
    };
    setDemoCheckout(meData.demoCheckout);
    setStripeReady(meData.stripeConfigured);
    const response = await fetch("/api/jobs");
    if (!response.ok) {
      window.location.href = "/login";
      return;
    }
    const data = (await response.json()) as { jobs: Job[] };
    setJobs(data.jobs);
    const next = data.jobs.find((job) => job.id === selectId) ?? data.jobs[0] ?? null;
    setActive(next);
  }

  async function trace() {
    if (!file) {
      setError("Choose a PNG, JPG, WEBP, or GIF first.");
      return;
    }
    setPending(true);
    setError("");
    const form = new FormData();
    form.set("file", file);
    form.set("colorMode", colorMode);
    form.set("colorCount", String(colorCount));
    form.set("detail", String(detail));
    form.set("removeBackground", String(removeBackground));
    const response = await fetch("/api/jobs", { method: "POST", body: form });
    const data = (await response.json()) as { job?: Job; error?: string };
    setPending(false);
    if (!response.ok || !data.job) {
      setError(data.error ?? "Tracing failed.");
      return;
    }
    await refresh(data.job.id);
  }

  async function checkout() {
    if (!active) return;
    setPending(true);
    setError("");
    const response = await fetch(`/api/jobs/${active.id}/checkout`, { method: "POST" });
    const data = (await response.json()) as { redirect?: string; error?: string };
    setPending(false);
    if (!response.ok || !data.redirect) {
      setError(data.error ?? "Checkout could not start.");
      return;
    }
    window.location.href = data.redirect;
  }

  const originalSrc = active
    ? `/api/jobs/${active.id}/file/original`
    : previewUrl;
  const vectorSrc = active
    ? `/api/jobs/${active.id}/file/${active.locked ? "preview_png" : "png"}`
    : "";

  const pathHint = useMemo(() => {
    if (!svgMarkup) return "";
    const count = (svgMarkup.match(/<path\b/gi) ?? []).length;
    return `${count} vector path${count === 1 ? "" : "s"}`;
  }, [svgMarkup]);

  return (
    <div className="portal-grid">
      <aside className="panel">
        <p className="eyebrow">New graphic</p>
        <h2 style={{ fontSize: "2rem" }}>Upload and trace</h2>
        <div
          className={`dropzone ${drag ? "active" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDrag(false);
            const next = event.dataTransfer.files[0];
            if (next) setFile(next);
          }}
          onClick={() => document.getElementById("artwork")?.click()}
        >
          <strong>{selectedName}</strong>
          <p className="muted">Drop a raster image or browse. PNG, JPG, WEBP, GIF.</p>
          <input
            id="artwork"
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif"
            hidden
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </div>
        {file ? (
          <button className="btn btn-ghost" type="button" onClick={() => setFile(null)}>
            Remove file
          </button>
        ) : null}
        <div className="form" style={{ marginTop: 16 }}>
          <label>
            Color mode
            <select
              value={colorMode}
              onChange={(event) => {
                const next = event.target.value;
                setColorMode(next);
                setColorCount(next === "limited" ? 4 : next === "bw" ? 2 : 16);
              }}
            >
              <option value="full">Full Color</option>
              <option value="limited">Limited Colors</option>
              <option value="bw">Black & White</option>
            </select>
          </label>
          {colorMode !== "bw" ? (
            <label>
              Color count: {colorCount}
              <input
                type="range"
                min={colorMode === "limited" ? 2 : 4}
                max={colorMode === "limited" ? 8 : 32}
                value={colorCount}
                onChange={(event) => setColorCount(Number(event.target.value))}
              />
            </label>
          ) : null}
          <label>
            Smoothness / detail: {detail === 1 ? "Smooth" : detail === 3 ? "Detailed" : "Balanced"}
            <input
              type="range"
              min={1}
              max={3}
              value={detail}
              onChange={(event) => setDetail(Number(event.target.value))}
            />
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input
              type="checkbox"
              checked={removeBackground}
              onChange={(event) => setRemoveBackground(event.target.checked)}
            />
            Remove background
          </label>
          <button className="btn btn-accent" type="button" disabled={pending} onClick={() => void trace()}>
            {pending ? "Tracing…" : "Trace vector preview"}
          </button>
        </div>
        {error ? <p className="note">{error}</p> : null}
        <div className="history" style={{ marginTop: 22 }}>
          <p className="eyebrow">Order history</p>
          {jobs.length === 0 ? <p className="muted">No graphics yet.</p> : null}
          {jobs.map((job) => (
            <button
              key={job.id}
              className="btn btn-ghost"
              type="button"
              onClick={() => setActive(job)}
            >
              {job.originalFilename} · {job.status === "paid" ? "Paid" : "Preview"}
            </button>
          ))}
        </div>
      </aside>

      <section className="panel">
        <p className="eyebrow">Original vs vector</p>
        <h2 style={{ fontSize: "2rem" }}>
          {active ? active.originalFilename : "Preview a trace"}
        </h2>
        <div className="hero-actions">
          <button className="btn btn-ghost" type="button" onClick={() => setZoom((value) => Math.max(1, value - 0.25))}>
            Zoom out
          </button>
          <button className="btn btn-ghost" type="button" onClick={() => setZoom((value) => Math.min(3, value + 0.25))}>
            Zoom in
          </button>
          <span className="muted">{Math.round(zoom * 100)}%</span>
          {pathHint ? <span className="chip">{pathHint}</span> : null}
        </div>
        <div className="compare-grid" style={{ marginTop: 16 }}>
          <figure>
            <figcaption className="muted">Original raster</figcaption>
            <div className="zoom-stage">
              {originalSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={originalSrc}
                  alt="Original raster"
                  style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
                />
              ) : (
                <p className="muted" style={{ padding: 18 }}>Upload an image to begin.</p>
              )}
            </div>
          </figure>
          <figure>
            <figcaption className="muted">
              {active?.locked ? "Watermarked vector preview" : "Vectorized SVG"}
            </figcaption>
            <div className="zoom-stage">
              {svgMarkup ? (
                <div
                  className="zoom-inner"
                  style={{ transform: `scale(${zoom})` }}
                  dangerouslySetInnerHTML={{ __html: svgMarkup }}
                />
              ) : vectorSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={vectorSrc} alt="Vector preview" />
              ) : (
                <p className="muted" style={{ padding: 18 }}>Trace a file to compare paths.</p>
              )}
            </div>
          </figure>
        </div>

        {active ? (
          <div style={{ marginTop: 18 }}>
            {active.locked ? (
              <>
                <p className="note">
                  Preview is locked. Pay {formatUsd(active.amountCents)} to unlock SVG, PDF, EPS, and PNG.
                  {demoCheckout ? " Local preview uses demo checkout until Stripe is configured." : ""}
                  {!demoCheckout && !stripeReady
                    ? " Live checkout stays locked until Stripe is connected."
                    : ""}
                </p>
                <button
                  className="btn btn-accent"
                  type="button"
                  disabled={pending || (!demoCheckout && !stripeReady)}
                  onClick={() => void checkout()}
                >
                  Pay {site.pricing.label} and unlock
                </button>
              </>
            ) : (
              <>
                <p className="muted">Paid. Re-download these files anytime.</p>
                <div className="downloads">
                  {(["svg", "pdf", "eps", "png"] as const).map((kind) => (
                    <a
                      key={kind}
                      className="btn"
                      href={`/api/jobs/${active.id}/file/${kind}?download=1`}
                    >
                      Download {kind.toUpperCase()}
                    </a>
                  ))}
                </div>
                <details style={{ marginTop: 16 }}>
                  <summary>Inspect SVG paths</summary>
                  <pre style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>{svgMarkup.slice(0, 1800)}</pre>
                </details>
              </>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
