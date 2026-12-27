import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import {
  contactSilentDrop,
  isRateLimited,
  isValidEmail,
  resetContactRateLimit,
  validateContact,
} from "./lunchvotes-contact.ts";
import {
  getStoredValue,
  lunchvotesStoragePath,
  putStoredValue,
} from "./lunchvotes-store.ts";

describe("lunchvotes storage path", () => {
  it("nests storage.json under DATA_DIR/lunchvotes", () => {
    const previous = process.env.DATA_DIR;
    process.env.DATA_DIR = "/var/data";
    try {
      assert.equal(
        lunchvotesStoragePath(),
        path.join("/var/data", "lunchvotes", "storage.json"),
      );
    } finally {
      if (previous === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = previous;
    }
  });
});

describe("lunchvotes storage", () => {
  it("persists values to DATA_DIR/lunchvotes/storage.json", async () => {
    const previous = process.env.DATA_DIR;
    const dir = await mkdtemp(path.join(os.tmpdir(), "lunchvotes-"));
    process.env.DATA_DIR = dir;
    try {
      const missing = await getStoredValue("crew:TEST");
      assert.equal(missing.found, false);

      await putStoredValue("crew:TEST", '{"code":"TEST"}');
      const stored = await getStoredValue("crew:TEST");
      assert.equal(stored.found, true);
      if (stored.found) {
        assert.equal(stored.value, '{"code":"TEST"}');
      }

      const raw = await readFile(
        path.join(dir, "lunchvotes", "storage.json"),
        "utf8",
      );
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      assert.equal(parsed["crew:TEST"], '{"code":"TEST"}');
    } finally {
      if (previous === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = previous;
    }
  });
});

describe("lunchvotes contact validation", () => {
  it("accepts a normal email and rejects a bad one", () => {
    assert.equal(isValidEmail("pat@example.com"), true);
    assert.equal(isValidEmail("not-an-email"), false);
  });

  it("requires name, email, and message", () => {
    const result = validateContact({ name: "Pat", email: "pat@example.com" });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Please fill in all fields.");
    }
  });

  it("silently drops honeypot and instant submissions", () => {
    assert.equal(contactSilentDrop({ website: "http://spam.test" }), true);
    assert.equal(contactSilentDrop({ formLoadedAt: Date.now() }), true);
    assert.equal(
      contactSilentDrop({ formLoadedAt: Date.now() - 5000, website: "" }),
      false,
    );
  });

  it("rate-limits the sixth message from the same IP in an hour", () => {
    resetContactRateLimit();
    for (let i = 0; i < 5; i += 1) {
      assert.equal(isRateLimited("203.0.113.10"), false);
    }
    assert.equal(isRateLimited("203.0.113.10"), true);
    resetContactRateLimit();
  });
});
