// Unit tests for the web app's own logic. Run with: pnpm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type Citation, segments, sourceName, sourcePlace } from "../lib/answer.ts";
import { config } from "../lib/config.ts";
import { RateLimiter } from "../lib/rate-limit.ts";
import { safePath } from "../lib/safe-path.ts";
import { Credentials, Question } from "../lib/schemas.ts";
import { parseEvents } from "../lib/sse.ts";
import { wake } from "../lib/wake.ts";

describe("safePath", () => {
  it("keeps paths on this site", () => {
    assert.equal(safePath("/workspaces/abc?x=1"), "/workspaces/abc?x=1");
  });

  it("refuses anything that leaves the site", () => {
    for (const target of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "/\n/evil.example",
      "javascript:alert(1)",
      "",
      null,
      42,
    ]) {
      assert.equal(safePath(target), "/workspaces", String(target));
    }
  });
});

describe("parseEvents", () => {
  it("returns whole events and keeps the unfinished rest", () => {
    const { events, rest } = parseEvents(
      'event: token\ndata: {"text":"Refunds "}\n\nevent: token\ndata: {"text":"take"}\n\nevent: do',
    );
    assert.deepEqual(events, [
      { event: "token", data: { text: "Refunds " } },
      { event: "token", data: { text: "take" } },
    ]);
    assert.equal(rest, "event: do");
  });

  it("handles CRLF line ends and skips malformed data", () => {
    const { events } = parseEvents('event: done\r\ndata: {"ok":true}\r\n\r\nevent: token\ndata: {broken\n\n');
    assert.deepEqual(events, [{ event: "done", data: { ok: true } }]);
  });
});

const citation: Citation = {
  label: "P1",
  passage_id: "p1",
  document_id: "d1",
  document: "policy.pdf",
  page: 4,
  section: null,
  text: "Refunds take five days.",
};

describe("segments", () => {
  it("turns known labels into chips and drops labels outside the search", () => {
    const parts = segments("Refunds take five days [P1]. Shipping is free [P7].", [citation]);
    assert.deepEqual(parts, [
      { kind: "text", text: "Refunds take five days " },
      { kind: "cite", number: 1, citation },
      { kind: "text", text: ". Shipping is free " },
      { kind: "text", text: "." },
    ]);
  });

  it("leaves markup as plain text, never HTML", () => {
    const parts = segments('<img src=x onerror="alert(1)"> [P1]', [citation]);
    assert.equal(parts[0].kind, "text");
    assert.equal(parts[0].kind === "text" && parts[0].text, '<img src=x onerror="alert(1)"> ');
  });

  it("names a source for screen readers", () => {
    assert.equal(sourceName(citation, 1), "Source 1, policy.pdf, page 4");
    assert.equal(sourcePlace(citation), "policy.pdf, page 4");
  });
});

describe("RateLimiter", () => {
  it("refuses past the limit and starts over after the window", () => {
    let now = 0;
    const limiter = new RateLimiter(2, 60_000, () => now);
    assert.equal(limiter.hit("1.2.3.4"), 0);
    assert.equal(limiter.hit("1.2.3.4"), 0);
    assert.equal(limiter.hit("1.2.3.4"), 60);
    assert.equal(limiter.hit("5.6.7.8"), 0, "another address has its own count");
    now = 60_000;
    assert.equal(limiter.hit("1.2.3.4"), 0);
  });
});

describe("schemas", () => {
  it("reject unknown fields and bad values", () => {
    assert.equal(Question.safeParse({ question: "How long do refunds take?" }).success, true);
    assert.equal(Question.safeParse({ question: "How?", workspace_id: "other" }).success, false);
    assert.equal(Question.safeParse({ question: "  a " }).success, false);
    assert.equal(Credentials.safeParse({ email: "a@example.com", password: "short" }).success, false);
    assert.equal(Credentials.safeParse({ email: "not-an-email", password: "long enough" }).success, false);
  });
});

describe("citation labels", () => {
  it("reads [P01] as P1, the way the API does", () => {
    const parts = segments("Refunds take five days [P01].", [citation]);
    assert.deepEqual(parts[1], { kind: "cite", number: 1, citation });
  });
});

describe("wake", () => {
  const ok = async () => new Response(null, { status: 200 });

  it("answers 204 when the API and its database reply", async () => {
    const asked: string[] = [];
    const send = (async (url: string) => {
      asked.push(url);
      return ok();
    }) as unknown as typeof fetch;
    assert.equal(await wake("https://api.example", null, send, new RateLimiter(5, 60_000)), 204);
    assert.deepEqual(asked, ["https://api.example/readyz"]);
  });

  it("answers 503 when the API fails or cannot be reached", async () => {
    const failing = (async () => new Response(null, { status: 503 })) as unknown as typeof fetch;
    const down = (async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    const limiter = new RateLimiter(5, 60_000);
    assert.equal(await wake("https://api.example", null, failing, limiter), 503);
    assert.equal(await wake("https://api.example", null, down, limiter), 503);
  });

  it("refuses an address that calls too often, without calling the API", async () => {
    let calls = 0;
    const send = (async () => {
      calls += 1;
      return ok();
    }) as unknown as typeof fetch;
    const limiter = new RateLimiter(1, 60_000);
    assert.equal(await wake("https://api.example", "1.2.3.4", send, limiter), 204);
    assert.equal(await wake("https://api.example", "1.2.3.4", send, limiter), 429);
    assert.equal(calls, 1);
  });
});

describe("config", () => {
  const keys = [
    "SUPABASE_URL",
    "SUPABASE_PUBLISHABLE_KEY",
    "API_URL",
    "SITE_URL",
    "VERCEL_ENV",
    "VERCEL_URL",
    "VERCEL_PROJECT_PRODUCTION_URL",
  ];
  const saved = new Map(keys.map((key) => [key, process.env[key]]));
  const restore = () => {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };

  it("takes the site address from Vercel when SITE_URL is unset", () => {
    try {
      Object.assign(process.env, {
        SUPABASE_URL: "https://x.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
        API_URL: "https://api.example/",
        VERCEL_PROJECT_PRODUCTION_URL: "whence.vercel.app",
        VERCEL_URL: "whence-abc123.vercel.app",
        VERCEL_ENV: "production",
      });
      delete process.env.SITE_URL;
      assert.equal(config().siteUrl, "https://whence.vercel.app");
      assert.equal(config().apiUrl, "https://api.example");
      process.env.VERCEL_ENV = "preview";
      assert.equal(config().siteUrl, "https://whence-abc123.vercel.app");
    } finally {
      restore();
    }
  });

  it("refuses to run without the address of the site", () => {
    try {
      Object.assign(process.env, {
        SUPABASE_URL: "https://x.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
        API_URL: "https://api.example",
      });
      for (const key of ["SITE_URL", "VERCEL_ENV", "VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL"]) {
        delete process.env[key];
      }
      assert.throws(() => config(), /SITE_URL/);
    } finally {
      restore();
    }
  });
});
