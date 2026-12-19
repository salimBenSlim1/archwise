# Archwise Architecture Workbench

A local-first system design workbench for sketching service topologies, editing a relational data model, and exploring assumption-based capacity estimates.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Projects are saved in this browser's local storage; use **Export** to back up or move a project as JSON. No database or credentials are required for the canvas and simulator.

## AI architecture advisor (optional)

The advisor sends the current topology and simulation summary to Groq from a server-side route. The Groq secret is never exposed to browser code.

1. Copy `.env.example` to `.env.local`.
2. Set `GROQ_API_KEY` to a Groq API key.
3. Optionally set `GROQ_MODEL` to a model available to your Groq account. The default is `openai/gpt-oss-20b`.
4. Restart the development server.

For Vercel, add those values in **Project Settings → Environment Variables**. Do not commit `.env.local` or put the key in a `NEXT_PUBLIC_` variable. Render is not needed for this version; add a database or separate service later if accounts, shared projects, or background processing become product requirements.

The advisor validates and limits incoming architecture data and applies a best-effort per-instance rate limit. For a larger public launch, configure Vercel Firewall or a shared rate limiter.

## Capacity model v0.1

The simulator calculates peak request rate as:

`concurrent users × requests per user per minute ÷ 60`

Its illustrative limits are 80 application RPS per API vCPU, 220 database reads per vCPU per second, and 90 database writes per vCPU per second. Database instances scale modeled read and write capacity, read replicas add read capacity, and an included cache reduces modeled database reads by the configured hit rate. The estimate is limited by the smallest modeled tier.

These are explicit starting assumptions, not vendor benchmarks or production guarantees. The model does not yet account for request-specific CPU time, memory pressure, network limits, queue drain rates, database connection pools, or multi-region behavior. Validate a real system with measurements and load tests.

## Checks

```bash
npm run lint
npm run build
```
