"use client";

import Link from "next/link";
import { useState } from "react";
import { site } from "@config/site";

export function AuthForm({
  mode,
  showDemo,
  googleEnabled,
  googleNotice,
}: {
  mode: "login" | "signup";
  showDemo: boolean;
  googleEnabled: boolean;
  googleNotice: string;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const notice = error || googleNotice;

  async function submit(formData: FormData) {
    setPending(true);
    setError("");
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    };
    const response = await fetch(mode === "signup" ? "/api/auth/signup" : "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not continue.");
      return;
    }
    window.location.href = "/vectorize";
  }

  async function demo(role: "customer" | "admin") {
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Demo sign-in failed.");
      return;
    }
    window.location.href = role === "admin" ? "/admin" : "/vectorize";
  }

  return (
    <div className="auth-card panel">
      <p className="eyebrow">{site.brand}</p>
      <h1 style={{ fontSize: "2.4rem" }}>
        {mode === "signup" ? "Create your portal" : "Log in"}
      </h1>
      <p className="muted">
        {mode === "signup"
          ? "Register to upload artwork, preview traced paths, and download files after payment."
          : "Sign in to the vectorizing and tracing tool."}
      </p>
      <div className="google-auth">
        {googleEnabled ? (
          <a className="btn btn-google" href="/api/auth/google">
            Continue with Google
          </a>
        ) : (
          <button className="btn btn-google" type="button" disabled>
            Continue with Google
          </button>
        )}
        {!googleEnabled && !googleNotice ? (
          <p className="muted">Google sign-in is not available yet.</p>
        ) : null}
      </div>
      <p className="auth-divider">or use email</p>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(new FormData(event.currentTarget));
        }}
      >
        {mode === "signup" ? (
          <label>
            Name
            <input name="name" required minLength={2} autoComplete="name" />
          </label>
        ) : null}
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            minLength={site.limits.minPasswordLength}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
          />
        </label>
        {notice ? <p className="note">{notice}</p> : null}
        <button className="btn btn-accent" disabled={pending} type="submit">
          {pending ? "Working…" : mode === "signup" ? "Create account" : "Log in"}
        </button>
      </form>
      {showDemo ? (
        <div className="note" style={{ marginTop: 16 }}>
          Local preview can open a fresh demo portal without a shared password.
          <div className="hero-actions">
            <button className="btn" type="button" disabled={pending} onClick={() => void demo("customer")}>
              Use demo customer
            </button>
            <button className="btn btn-ghost" type="button" disabled={pending} onClick={() => void demo("admin")}>
              Use local demo admin
            </button>
          </div>
        </div>
      ) : null}
      <p className="muted" style={{ marginTop: 16 }}>
        {mode === "signup" ? (
          <>
            Already registered? <Link href="/login">Log in</Link>
          </>
        ) : (
          <>
            New here? <Link href="/signup">Create an account</Link>
          </>
        )}
      </p>
    </div>
  );
}
