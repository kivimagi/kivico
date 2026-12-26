"use client";

import { useEffect, useState } from "react";
import { formatUsd } from "@config/site";
import { TraceCompare } from "@/components/TraceCompare";

type RecentJob = {
  id: string;
  email: string;
  original_filename: string;
  status: string;
  amount_cents: number;
  path_count: number;
  payment_mode: string | null;
  created_at: string;
  width?: number;
  height?: number;
};

type Overview = {
  customers: number;
  jobs: number;
  paidJobs: number;
  revenueCents: number;
  recentJobs: RecentJob[];
  people: Array<{
    id: string;
    email: string;
    name: string;
    is_admin: boolean;
    jobs: string;
  }>;
};

type InspectedJob = {
  id: string;
  originalFilename: string;
  status: string;
  paymentMode: string | null;
  amountCents: number;
  pathCount: number;
  width: number;
  height: number;
  createdAt: string;
  email: string;
};

export function AdminBoard() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [inspectId, setInspectId] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/admin/overview")
      .then(async (response) => {
        const body = (await response.json()) as Overview & { error?: string };
        if (!response.ok) throw new Error(body.error ?? "Admin access required.");
        setData(body);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load admin.");
      });
  }, []);

  if (error) return <p className="note">{error}</p>;
  if (!data) return <p className="muted">Loading owner overview…</p>;

  return (
    <div>
      <div className="admin-stats">
        <article className="card"><h3>Customers</h3><p>{data.customers}</p></article>
        <article className="card"><h3>Jobs</h3><p>{data.jobs}</p></article>
        <article className="card"><h3>Paid jobs</h3><p>{data.paidJobs}</p></article>
        <article className="card"><h3>Revenue</h3><p>{formatUsd(data.revenueCents)}</p></article>
      </div>
      <h2 style={{ marginTop: 28, fontSize: "2rem" }}>Generated jobs</h2>
      <p className="muted">Open a job to inspect original vs vector paths and download production files.</p>
      <table>
        <thead>
          <tr>
            <th>Job</th>
            <th>Customer</th>
            <th>File</th>
            <th>Status</th>
            <th>Paths</th>
            <th>Amount</th>
            <th>Inspect</th>
          </tr>
        </thead>
        <tbody>
          {data.recentJobs.map((job) => (
            <tr
              key={job.id}
              className="admin-job-row"
              onClick={() => setInspectId(job.id)}
            >
              <td>{job.id}</td>
              <td>{job.email}</td>
              <td>{job.original_filename}</td>
              <td>{job.status}{job.payment_mode ? ` · ${job.payment_mode}` : ""}</td>
              <td>{job.path_count}</td>
              <td>{formatUsd(Number(job.amount_cents))}</td>
              <td>
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setInspectId(job.id);
                  }}
                >
                  Inspect
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {inspectId ? (
        <TraceInspector
          key={inspectId}
          jobId={inspectId}
          onClose={() => setInspectId(null)}
        />
      ) : null}
      <h2 style={{ marginTop: 28, fontSize: "2rem" }}>Customers</h2>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Jobs</th>
            <th>Role</th>
          </tr>
        </thead>
        <tbody>
          {data.people.map((person) => (
            <tr key={person.id}>
              <td>{person.name}</td>
              <td>{person.email}</td>
              <td>{person.jobs}</td>
              <td>{person.is_admin ? "Admin" : "Customer"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TraceInspector({
  jobId,
  onClose,
}: {
  jobId: string;
  onClose: () => void;
}) {
  const [job, setJob] = useState<InspectedJob | null>(null);
  const [svgMarkup, setSvgMarkup] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/admin/jobs/${jobId}`)
      .then(async (response) => {
        const body = (await response.json()) as { job?: InspectedJob; error?: string };
        if (!response.ok || !body.job) {
          throw new Error(body.error ?? "Could not load this job.");
        }
        if (!cancelled) setJob(body.job);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load this job.");
        }
      });
    void fetch(`/api/jobs/${jobId}/file/svg`)
      .then((response) => (response.ok ? response.text() : ""))
      .then((markup) => {
        if (!cancelled) setSvgMarkup(markup);
      });
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  return (
    <div className="inspector-backdrop" role="presentation" onClick={onClose}>
      <section
        className="inspector-panel panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trace-inspector-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="inspector-head">
          <div>
            <p className="eyebrow">Trace inspector</p>
            <h2 id="trace-inspector-title" style={{ fontSize: "2rem" }}>
              {job?.originalFilename ?? "Loading job…"}
            </h2>
          </div>
          <button className="btn btn-ghost" type="button" onClick={onClose}>
            Close
          </button>
        </div>
        {error ? <p className="note">{error}</p> : null}
        {job ? (
          <>
            <dl className="inspector-meta">
              <div><dt>Job</dt><dd>{job.id}</dd></div>
              <div><dt>Customer</dt><dd>{job.email}</dd></div>
              <div><dt>Filename</dt><dd>{job.originalFilename}</dd></div>
              <div><dt>Status</dt><dd>{job.status}{job.paymentMode ? ` · ${job.paymentMode}` : ""}</dd></div>
              <div><dt>Paths</dt><dd>{job.pathCount}</dd></div>
              <div><dt>Dimensions</dt><dd>{job.width} × {job.height}</dd></div>
              <div><dt>Created</dt><dd>{formatTime(job.createdAt)}</dd></div>
              <div><dt>Amount</dt><dd>{formatUsd(job.amountCents)}</dd></div>
            </dl>
            <TraceCompare
              originalSrc={`/api/jobs/${job.id}/file/original`}
              svgMarkup={svgMarkup}
              vectorCaption="Traced vector"
            />
            <p className="muted" style={{ marginTop: 16 }}>
              Admin downloads are available for paid and unpaid jobs.
            </p>
            <div className="downloads" style={{ marginTop: 10 }}>
              {(["svg", "pdf", "eps", "png"] as const).map((kind) => (
                <a
                  key={kind}
                  className="btn"
                  href={`/api/jobs/${job.id}/file/${kind}?download=1`}
                >
                  Download {kind.toUpperCase()}
                </a>
              ))}
            </div>
          </>
        ) : !error ? (
          <p className="muted">Loading original and traced paths…</p>
        ) : null}
      </section>
    </div>
  );
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}
