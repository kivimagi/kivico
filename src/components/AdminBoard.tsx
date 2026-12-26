"use client";

import { useEffect, useState } from "react";
import { formatUsd } from "@config/site";

type Overview = {
  customers: number;
  jobs: number;
  paidJobs: number;
  revenueCents: number;
  recentJobs: Array<{
    id: string;
    email: string;
    original_filename: string;
    status: string;
    amount_cents: number;
    path_count: number;
    payment_mode: string | null;
    created_at: string;
  }>;
  people: Array<{
    id: string;
    email: string;
    name: string;
    is_admin: boolean;
    jobs: string;
  }>;
};

export function AdminBoard() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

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
      <table>
        <thead>
          <tr>
            <th>Job</th>
            <th>Customer</th>
            <th>File</th>
            <th>Status</th>
            <th>Paths</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {data.recentJobs.map((job) => (
            <tr key={job.id}>
              <td>{job.id}</td>
              <td>{job.email}</td>
              <td>{job.original_filename}</td>
              <td>{job.status}{job.payment_mode ? ` · ${job.payment_mode}` : ""}</td>
              <td>{job.path_count}</td>
              <td>{formatUsd(Number(job.amount_cents))}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
