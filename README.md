# Whence

Whence answers questions from your team's own documents and cites the passage behind every claim. When the documents do not contain the answer, it says so instead of guessing.

Status: in development since November 2026. Not ready for use yet.

## What it will do

- Answer questions about uploaded PDFs, Markdown and plain text files.
- Attach a citation to every claim. Each citation opens the exact passage, with its page or section.
- Show the closest passages and say plainly when the documents do not cover a question.
- Keep each workspace's documents private to its members, enforced in the API and again in the database.

## How it works

A Next.js web app talks to a Python API built with FastAPI. The API runs a LangGraph agent that searches documents stored in Postgres with pgvector, using vector and keyword search together, and writes answers that cite their sources. Every service it uses runs on a free plan. Diagrams, data flow and trade-offs are in [docs/architecture.md](docs/architecture.md).

## Docs

- [Product spec](docs/product-spec.md): the problem, the users, the scope and the quality targets
- [Architecture](docs/architecture.md): components, data flow, the security model and the decisions behind them
- [Engineering concepts](docs/engineering-concepts.md): how Whence deals with rate limits, retries, backups and other production concerns
- [Roadmap](docs/roadmap.md): the build plan, day by day
- [How we work](docs/workflow.md): branches, reviews and the definition of done

## Develop

The repository opens in GitHub Codespaces with its tools installed. On the repository page, tap the green Code button, open the Codespaces tab and tap Create codespace on main. The first start takes a few minutes while the container builds.

The dev container in `.devcontainer/` provides Python 3.14 with uv, Node 24, Docker and the GitHub CLI. The web app in `web/` uses pnpm: install it once with `npm install --global pnpm@10.28.0`.

The API lives in `api/`. Its tests need a Postgres database they can wipe. In a codespace, start one with `docker run -d --name whence-db -p 5432:5432 -e POSTGRES_USER=whence_test -e POSTGRES_PASSWORD=whence_test -e POSTGRES_DB=whence_test pgvector/pgvector:pg17`, then run the commands in [CLAUDE.md](CLAUDE.md) under Commands.

Codespaces is free within GitHub Free's monthly allowance of 120 core hours, which is 60 hours on the 2-core machine this container uses, and 15 GB-month of storage ([pricing](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)). On an account with no payment method, GitHub blocks Codespaces when the allowance runs out instead of charging. Stop the codespace when you finish: open github.com/codespaces, tap the three dots next to it, then Stop codespace. A stopped codespace still uses storage, so delete it from the same menu when you no longer need it.

## Deploy

The API runs on Render's free plan, built from `api/Dockerfile` as [render.yaml](render.yaml) describes. The web app runs on Vercel's Hobby plan with `web/` as its root directory, and Supabase's free plan holds the database and runs sign-in. Free servers sleep when idle, so the first visit after a quiet spell can take up to a minute.

## Security

Found a vulnerability? Please report it privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## License

[MIT](LICENSE)
