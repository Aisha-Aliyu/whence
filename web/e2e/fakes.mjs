// Local stand-ins for the two outside services, for the end-to-end tests only:
// Supabase Auth (sign-up, sign-in, refresh, sign-out and the signing keys) and
// Cloudflare Workers AI (embeddings and a streamed answer). Everything else in
// the tests is real: the web app, the API and Postgres.
import { createServer } from "node:http";
import { generateKeyPairSync, randomUUID, sign } from "node:crypto";

const PORT = 54321;
const BASE = `http://127.0.0.1:${PORT}`;
const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const KID = "e2e-key";
const jwk = { ...publicKey.export({ format: "jwk" }), kid: KID, alg: "ES256", use: "sig" };

const users = new Map(); // email -> { id, password }
const refreshTokens = new Map(); // refresh token -> email

const base64url = (data) => Buffer.from(data).toString("base64url");

function token(user, email) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "ES256", typ: "JWT", kid: KID }));
  const payload = base64url(
    JSON.stringify({
      sub: user.id,
      aud: "authenticated",
      iss: `${BASE}/auth/v1`,
      iat: now,
      exp: now + 3600,
      email,
      role: "authenticated",
      aal: "aal1",
      session_id: randomUUID(),
      is_anonymous: false,
    }),
  );
  const signature = sign("sha256", Buffer.from(`${header}.${payload}`), {
    key: privateKey,
    dsaEncoding: "ieee-p1363",
  });
  return `${header}.${payload}.${base64url(signature)}`;
}

function session(email) {
  const user = users.get(email);
  const refresh = randomUUID();
  refreshTokens.set(refresh, email);
  const now = new Date().toISOString();
  return {
    access_token: token(user, email),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: refresh,
    user: {
      id: user.id,
      aud: "authenticated",
      role: "authenticated",
      email,
      email_confirmed_at: now,
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: {},
      identities: [],
      created_at: now,
      updated_at: now,
    },
  };
}

// Words hashed into 384 numbers: texts that share words get similar vectors.
function embed(text) {
  const vector = new Array(384).fill(0);
  for (const word of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    let hash = 0;
    for (const char of word) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    vector[hash % 384] += 1;
  }
  vector[383] += 0.01; // never all zeros
  return vector;
}

// Answers from the passage that shares the most words with the question, with
// its label, or says the documents do not cover it.
function reply(prompt) {
  const question = (prompt.split("Question:").pop() ?? "").toLowerCase();
  const words = new Set(question.match(/[a-z0-9]+/g) ?? []);
  let best = { number: 0, score: 0, text: "" };
  for (const [, number, body] of prompt.matchAll(/<passage id="P(\d+)">\n(?:Source:[^\n]*\n)?([\s\S]*?)\n<\/passage>/g)) {
    const score = (body.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => words.has(w) && w.length > 3).length;
    if (score > best.score) best = { number: Number(number), score, text: body };
  }
  if (!best.number || question.includes("wi-fi")) return "The documents do not cover this.";
  const sentence = best.text.split(/(?<=[.!?])\s/)[0].trim();
  return `${sentence} [P${best.number}]`;
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  return body ? JSON.parse(body) : {};
}

function send(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(body === undefined ? "" : JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, BASE);
  const path = url.pathname;
  try {
    if (path === "/health") return send(response, 200, { ok: true });
    if (path === "/auth/v1/.well-known/jwks.json") return send(response, 200, { keys: [jwk] });

    if (path === "/auth/v1/signup" && request.method === "POST") {
      const { email, password } = await readJson(request);
      if (users.has(email)) return send(response, 422, { code: 422, msg: "User already registered" });
      users.set(email, { id: randomUUID(), password });
      return send(response, 200, session(email));
    }
    if (path === "/auth/v1/token" && request.method === "POST") {
      const body = await readJson(request);
      if (url.searchParams.get("grant_type") === "password") {
        const user = users.get(body.email);
        if (!user || user.password !== body.password) {
          return send(response, 400, { error: "invalid_grant", error_description: "Invalid login credentials" });
        }
        return send(response, 200, session(body.email));
      }
      const email = refreshTokens.get(body.refresh_token);
      if (!email) return send(response, 400, { error: "invalid_grant" });
      refreshTokens.delete(body.refresh_token);
      return send(response, 200, session(email));
    }
    if (path === "/auth/v1/logout") return send(response, 204);
    if (path === "/auth/v1/user") return send(response, 401, { msg: "Use the access token" });

    const model = path.match(/^\/client\/v4\/accounts\/[^/]+\/ai\/run\/(.+)$/)?.[1];
    if (model?.includes("bge")) {
      const { text } = await readJson(request);
      return send(response, 200, { success: true, result: { data: text.map(embed) } });
    }
    if (model?.includes("llama")) {
      const { messages } = await readJson(request);
      const answer = reply(messages.at(-1).content);
      response.writeHead(200, { "content-type": "text/event-stream" });
      for (let i = 0; i < answer.length; i += 12) {
        response.write(`data: ${JSON.stringify({ response: answer.slice(i, i + 12) })}\n\n`);
        // Slow enough that the tests can see a half-written answer.
        await new Promise((resolve) => setTimeout(resolve, 80));
      }
      response.end("data: [DONE]\n\n");
      return;
    }
    send(response, 404, { error: "not found" });
  } catch (error) {
    send(response, 500, { error: String(error) });
  }
});

server.listen(PORT, "127.0.0.1", () => console.log(`fakes on ${BASE}`));
