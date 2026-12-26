import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { listedAdminEmail } from "./admin-emails.ts";
import { canDownloadPaidFile, jobUnlocked } from "./job-access.ts";
import { traceViewClass, traceViewLabel } from "./trace-view.ts";

describe("payment gating", () => {
  it("keeps unpaid customer jobs locked", () => {
    assert.equal(jobUnlocked("preview", false), false);
    assert.equal(
      canDownloadPaidFile({ jobStatus: "preview", isAdmin: false, isOwner: true }),
      false,
    );
  });

  it("unlocks paid customer jobs", () => {
    assert.equal(jobUnlocked("paid", false), true);
    assert.equal(
      canDownloadPaidFile({ jobStatus: "paid", isAdmin: false, isOwner: true }),
      true,
    );
  });

  it("lets admins download unpaid jobs without marking them paid", () => {
    assert.equal(jobUnlocked("preview", true), true);
    assert.equal(
      canDownloadPaidFile({ jobStatus: "preview", isAdmin: true, isOwner: false }),
      true,
    );
  });

  it("does not let a customer download someone else's paid job", () => {
    assert.equal(
      canDownloadPaidFile({ jobStatus: "paid", isAdmin: false, isOwner: false }),
      false,
    );
  });
});

describe("admin emails", () => {
  it("matches listed ADMIN_EMAILS case-insensitively", () => {
    const previous = process.env.ADMIN_EMAILS;
    process.env.ADMIN_EMAILS = "kivimagi@gmail.com, owner@example.com";
    try {
      assert.equal(listedAdminEmail("KiviMagi@gmail.com"), true);
      assert.equal(listedAdminEmail("customer@example.com"), false);
    } finally {
      if (previous === undefined) delete process.env.ADMIN_EMAILS;
      else process.env.ADMIN_EMAILS = previous;
    }
  });
});

describe("trace view modes", () => {
  it("labels filled, outlines, and filled + outlines", () => {
    assert.equal(traceViewLabel("filled"), "Filled");
    assert.equal(traceViewLabel("outlines"), "Outlines (Wireframe)");
    assert.equal(traceViewLabel("filled-outlines"), "Filled + Outlines");
    assert.equal(traceViewClass("outlines"), "trace-view-outlines");
  });
});
