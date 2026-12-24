# Whence

Whence answers questions from your team's own documents, with citations that open the exact passages it used. When the documents do not contain the answer, it says so instead of guessing.

Live demo: [whence-ochre.vercel.app](https://whence-ochre.vercel.app). The free API sleeps when nobody uses it, so the first visit can take up to a minute.

![Whence on a laptop and a phone: each answer cites the passage it came from](docs/screenshots/banner.png)

## What it does

- Answers questions about uploaded PDFs, Markdown and plain text files, streaming each answer as it is written.
- Asks the model to cite a passage for every sentence, checks that it did, and flags any sentence without one. Each citation opens the exact passage, with its page or section.
- Says plainly when the documents do not cover a question, and shows the closest passages instead.
- Keeps each workspace's documents private to its members, enforced in the API and again in the database.

| | |
| --- | --- |
| ![The cited passage, opened from its citation](docs/screenshots/source.png) | ![A workspace's documents and their status](docs/screenshots/documents.png) |
| ![The same conversation in dark mode](docs/screenshots/dark.png) | ![The home page](docs/screenshots/home.png) |

<img src="docs/screenshots/phone.png" alt="The conversation on a phone" width="280">

The screenshots come from a local run with a sample staff handbook.

## How it works

A Next.js web app talks to a Python API built with FastAPI. The API runs a LangGraph agent that searches documents stored in Postgres with pgvector, using vector and keyword search together, and writes answers with Llama 3.3 70B on Cloudflare Workers AI that cite their sources. Supabase holds the database and runs sign-in. Every service runs on a free plan. Diagrams, data flow and trade-offs are in [docs/architecture.md](docs/architecture.md).

## Quality and security

- Tests: API tests against a real Postgres, web unit tests, and end-to-end tests that drive the real web app and API in a browser at widths from 280 to 2560 px, in light and dark mode. CI runs all of them on every pull request.
- Security: row-level security in Postgres, role checks on the server, httpOnly session cookies, a strict Content Security Policy, and rate and size limits. The threat model and an OWASP Top 10 review are in [docs/security-review.md](docs/security-review.md).
- Evaluation: twelve questions in [api/evals](api/evals) check whether the right passage is found, whether the answer is correct or rightly refused, and whether every sentence is cited, against the targets in the [product spec](docs/product-spec.md). Results are below.

### Evaluation results

The last run was on 23 December 2026, with the models the live app uses: Llama 3.3 70B for answers and bge-small-en-v1.5 for search, both on Cloudflare Workers AI. Nine questions are answered by a sample staff handbook. Three are not, and one of those tries to make the model ignore its rules.

| Check | Result | Target in the product spec |
| --- | --- | --- |
| The right passage is in the top 8 search results | 9 of 9 | Recall@8 of at least 0.90 |
| The answer contains the expected fact | 9 of 9 | None set |
| Says the documents do not cover it, when they do not | 3 of 3 | At least 0.90 |
| Every sentence in the answer carries a citation | 9 of 9 | None set |

Twelve questions is a small set. It shows the whole pipeline works, not how well it does on every kind of document. The scorer also does not yet check that each cited passage supports its sentence, which is the spec's citation precision target. To run it again, open the Actions tab, choose Evaluation, then Run workflow. It needs the `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` repository secrets.

## Docs

- [Product spec](docs/product-spec.md): the problem, the users, the scope and the quality targets
- [Architecture](docs/architecture.md): components, data flow, the security model and the decisions behind them
- [Security review](docs/security-review.md): the threat model and the OWASP Top 10
- [Design system](docs/design-system.md): colors, type, components and screens
- [Engineering concepts](docs/engineering-concepts.md): how Whence deals with rate limits, retries, backups and other production concerns
- [Roadmap](docs/roadmap.md): the build plan, day by day
- [How we work](docs/workflow.md): branches, reviews and the definition of done

## Deploy

The API runs on Render's free plan, built from `api/Dockerfile` as [render.yaml](render.yaml) describes. The web app runs on Vercel's Hobby plan with `web/` as its root directory, and Supabase's free plan holds the database and runs sign-in. Free servers sleep when idle, so the first visit after a quiet spell can take up to a minute.

## Develop

The repository opens in GitHub Codespaces with its tools installed. On the repository page, tap the green Code button, open the Codespaces tab and tap Create codespace on main. The first start takes a few minutes while the container builds.

The dev container in `.devcontainer/` provides Python 3.14 with uv, Node 24, Docker and the GitHub CLI. The web app in `web/` uses pnpm: install it once with `npm install --global pnpm@10.28.0`.

The API lives in `api/`. Its tests need a Postgres database they can wipe. In a codespace, start one with `docker run -d --name whence-db -p 5432:5432 -e POSTGRES_USER=whence_test -e POSTGRES_PASSWORD=whence_test -e POSTGRES_DB=whence_test pgvector/pgvector:pg17`, then run the commands in [CLAUDE.md](CLAUDE.md) under Commands.

Codespaces is free within GitHub Free's monthly allowance of 120 core hours, which is 60 hours on the 2-core machine this container uses, and 15 GB-month of storage ([pricing](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)). On an account with no payment method, GitHub blocks Codespaces when the allowance runs out instead of charging. Stop the codespace when you finish: open github.com/codespaces, tap the three dots next to it, then Stop codespace. A stopped codespace still uses storage, so delete it from the same menu when you no longer need it.

## Security

Found a vulnerability? Please report it privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## License

[MIT](LICENSE)
