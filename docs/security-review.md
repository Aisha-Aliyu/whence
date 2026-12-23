# Security review

Day 8 review of Whence: what it protects, from whom, where the trust boundaries are, how it measures against the [OWASP Top 10:2025](https://owasp.org/Top10/2025/), what changed as a result, and what is still open.

## What we protect

- The text of each team's documents, and the answers built from it.
- Which teams exist and who belongs to them.
- User accounts: email addresses and sessions.
- The free model quota: one person draining it stops answers for everyone.

## Who might attack

| Who | Wants | Main defense |
| --- | --- | --- |
| A stranger on the internet | Any team's documents, or a working account without an invitation | Supabase Auth, httpOnly session cookies, API checks on every request |
| A user of one team | Another team's documents | Membership checks in the API and row-level security in Postgres |
| A team member with the member role | To upload or delete | Role checks in the API, again in database policies |
| Someone who writes a document | To make the model follow instructions hidden in it | Passages in marked blocks, no tools for the agent, answers shown as plain text |
| Anyone with a script | To exhaust memory, the database or the model quota | Size limits, rate limits, timeouts |

## Trust boundaries

1. Browser to web server: the browser holds only httpOnly cookies. Every page carries a fresh CSP nonce, forms post only to our origin, and redirects stay on our site.
2. Web server to API: the web server forwards the user's access token. The API trusts nothing from the web server except a token it verifies itself (signature, issuer, audience, expiry, ES256 or RS256 only).
3. API to Postgres: every request runs as `whence_app`, a role row-level security applies to, with the user's ID set for that one transaction.
4. API to Workers AI: document text and questions leave our servers here, to a provider that does not train on them. Model output comes back as untrusted text.

## OWASP Top 10:2025

| Risk | How Whence handles it | Proof |
| --- | --- | --- |
| A01 Broken Access Control | Membership and role checks in every route, row-level security as the second lock, 404 for another team's workspace, a composite key that ties each passage to its document's workspace. No feature fetches URLs, so there is no SSRF | Isolation tests in the API (`test_workspaces.py`, `test_documents.py`, `test_search.py`) and the end-to-end test "nobody can open another team's workspace" |
| A02 Security Misconfiguration | CSP with nonces, `X-Frame-Options`, `nosniff`, a strict referrer policy, API docs off by default, `no-store` on every API response, error responses without internals | `test_guard.py`, `web/proxy.ts`, `web/next.config.ts` |
| A03 Software Supply Chain Failures | Exact versions in lockfiles, pnpm installs only versions at least 7 days old, uv only versions published before a set date, a check of every package before Claude Code installs it, Dependabot, dependency review in CI | `api/pyproject.toml`, `web/pnpm-workspace.yaml`, `.claude/hooks/` |
| A04 Cryptographic Failures | Supabase Auth hashes passwords; the API verifies asymmetric JWT signatures; both hosts serve HTTPS only once deployed; cookies are `Secure` in production | `test_health_and_auth.py` refuses expired, unsigned (`none`), shared-secret (HS256), wrong-audience and wrong-issuer tokens |
| A05 Injection | Parameterized SQL only, full-text queries that Postgres builds from plain text (`plainto_tsquery`), model output rendered as text, document text kept inside marked prompt blocks | `test_agent.py` (a passage cannot break out of its block), the web unit test that markup stays text |
| A06 Insecure Design | The agent has no tools, answers must cite passages from this search, the API refuses uploads it cannot check by content | `test_agent.py`, `test_extract.py` |
| A07 Authentication Failures | Supabase Auth with server-side calls only, one message for a wrong email or password, sign-in limited per IP, sign-out clears the device before it calls Supabase, and that call gives up after 10 seconds, so signing out works even if Supabase is down | The end-to-end sign-up and sign-out test, the rate limiter unit test |
| A08 Software or Data Integrity Failures | Uploads checked by content, duplicate uploads detected by SHA-256, workflow changes added by a human only, CodeRabbit review on every pull request | `test_extract.py`, `test_documents.py` |
| A09 Security Logging and Alerting Failures | Model calls, retries and failures are logged with counts, never with document text, questions or tokens | `app/llm.py`, `app/embeddings.py` |
| A10 Mishandling of Exceptional Conditions | One error format, timeouts on every network call, bounded retries, a failed embedding marks the document failed, an answer that stops early is flagged | `test_embeddings.py`, `test_llm.py`, `test_ask.py`, `web/components/ask.tsx` |

## Fixed on Day 8

- The API's interactive docs (`/docs`, `/openapi.json`) are off unless `API_DOCS=true`.
- Every API response now carries `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`, including the response to an unexpected error.
- JSON bodies must state their length and stay under 64 KB, so a huge body cannot fill the API's memory. Chunked bodies are refused, because they can run past the length they state. Only the upload route skips this check, and it keeps its own streaming limit.
- The Workers AI address can change for tests, but only to an address on the same machine, so a wrong setting cannot send the API token or document text anywhere else.
- Workspace creation is limited to 10 an hour per user.
- Two queries that joined SQL text with `+` now use whole constants, as CLAUDE.md asks.
- pypdf moved to 7.3.1 for GHSA-vxwm-8m4v-3m2w, a memory exhaustion bug with crafted PDFs (pull request 15).
- End-to-end tests now run the real web app, API and Postgres against local fakes of Supabase Auth and Workers AI.

## Still open

- orjson, which LangGraph and LangSmith pull in, has advisories with no fixed release. Whence never reaches it: it serves LangSmith tracing (off), LangGraph checkpoints and the LangGraph platform client, none of which we use. Dependabot will propose the fix when one exists.
- Rate limit counts live in memory, per instance. Fine for one API instance; more would need shared storage.
- Account deletion is by request, through GitHub. A self-service path needs the privileged database function described in the architecture.
- A citation is checked for pointing at a real passage, not for whether the passage supports the sentence.
- Email addresses are not confirmed in the demo, because Supabase's built-in email only reaches the project's own team. Anyone can sign up with an address they do not own, but they only get an empty account of their own.
- The API connects as the database owner and drops to `whence_app` in every transaction. A separate login role without owner rights would be stricter.
- Deploy settings to keep: Supabase's minimum password length at 8, its Site URL set to the Vercel address, and `API_DOCS` unset on Render.
