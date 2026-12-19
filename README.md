<p align="center">
  <img src="./archwise.png" alt="Archwise application preview" width="100%" />
</p>

<h1 align="center">Archwise</h1>

<p align="center">
  Design system architectures, explore capacity assumptions, and get AI-assisted feedback — all in one visual workbench.
</p>

<p align="center">
  <a href="#getting-started">Getting started</a> ·
  <a href="#using-archwise">How to use</a> ·
  <a href="#capacity-estimates">Capacity model</a> ·
  <a href="#deployment">Deploy</a>
</p>

---

## What is Archwise?

Archwise is a browser-based system design workbench for developers who want to reason about architecture before building it. Create an infrastructure diagram, model your data, adjust workload assumptions, and inspect an illustrative capacity estimate as your design changes.

The project is local-first: you can use the canvases and simulator without creating an account, configuring a database, or providing an API key.

## Features

- **Architecture canvas** — visually compose a system from common building blocks such as users, CDN, load balancers, API servers, caches, databases, queues, and object storage.
- **Editable components** — adjust resources such as instance count, vCPU, memory, and database read replicas.
- **Data model canvas** — sketch entities and their relationships separately from your infrastructure design.
- **Workload controls** — experiment with concurrent users, requests per user per minute, read/write mix, and cache hit ratio.
- **Live capacity estimates** — see estimated incoming traffic, modeled tier capacity, utilization, and the current bottleneck.
- **AI architecture advisor** — optionally send your design and simulation summary to Groq for plain-language RPS explanations, scale timing, and prioritized recommendations.
- **Import and export** — export a project as JSON and import it later or share it with someone else.
- **Local persistence** — projects are saved in your browser's local storage.

## Getting started

### Requirements

- Node.js (a current LTS release is recommended)
- npm

### Run locally

```bash
git clone https://github.com/salimBenSlim1/archwise.git
cd archwise
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

You can start designing immediately. The architecture canvas, data model canvas, and capacity estimator do not require any API credentials.

## Using Archwise

1. **Start with the architecture canvas.** Add the components your system needs and connect them to describe the request flow.
2. **Configure resources.** Select components and adjust the available resource settings, such as API instances, vCPU, memory, and database replicas.
3. **Set a workload.** Change the expected peak concurrent users, request rate per user, read ratio, and cache hit ratio.
4. **Inspect the estimate.** Review the incoming request rate, modeled capacity, utilization, and bottleneck. Change one part of the design at a time to explore trade-offs.
5. **Model your data.** Use the data model canvas to add entities and relationships.
6. **Ask the AI advisor (optional).** Configure a Groq API key to request feedback on the current design.
7. **Save or share your work.** Use the project export to download a JSON snapshot. Import that file in another browser session to continue.

> **Note:** Projects are stored in the current browser's local storage. Clearing browser data or switching browsers can remove access to locally saved projects, so export important work regularly.

## AI architecture advisor (optional)

The advisor uses a server-side API route to send architecture and simulation context to Groq. Your API key stays on the server and should never be exposed in client-side code.

1. Copy the example environment file:

   ```bash
   cp .env.example .env.local
   ```

2. Add your Groq API key to `.env.local`:

   ```env
   GROQ_API_KEY=your_groq_api_key
   ```

3. Optionally choose a model available to your Groq account:

   ```env
   GROQ_MODEL=openai/gpt-oss-20b
   ```

4. Restart the development server.

For deployment, add the same variables in your hosting provider's environment-variable settings. Never commit `.env.local`, and do not prefix the secret with `NEXT_PUBLIC_`.

The advisor has request validation and a best-effort per-instance rate limit. For a public production deployment, use a shared rate limiter and/or hosting-provider firewall controls appropriate to your traffic.

## Capacity estimates

Archwise currently uses a deliberately simple, assumption-based model. It estimates incoming request rate as:

```text
incoming RPS = concurrent users × requests per user per minute ÷ 60
```

The current illustrative capacity assumptions are:

| Modeled resource | Starting assumption |
| --- | ---: |
| API server | 80 requests/second per vCPU |
| Database reads | 220 reads/second per vCPU |
| Database writes | 90 writes/second per vCPU |

The model uses configured API and database resources, read replicas, and cache hit ratio to estimate the limiting tier.

**Important:** these values are starting assumptions, not benchmark results, vendor guarantees, or production capacity predictions. Real throughput depends on application code, query complexity, data size, hardware, network, connection pools, workload shape, and many other factors. Use load tests and production measurements before making infrastructure decisions.

The current estimator does not yet simulate every component or trace requests through the full connected topology. Components such as queues, CDN, and object storage are useful for documenting a design, but should not be interpreted as fully modeled performance behavior.

The advisor uses the simulator's 75% utilization watch point as a planning signal for when to begin load testing and prepare scaling options. This is not a universal production threshold or an automatic scaling rule; use sustained measurements, service-level objectives, and representative load tests to decide when to scale. If AI suggestions include unsupported estimates or conflict with the modeled scale state, Archwise explicitly shows rule-based recommendations instead.

## Tech stack

- [Next.js](https://nextjs.org/) 16 and [React](https://react.dev/) 19
- [TypeScript](https://www.typescriptlang.org/)
- [React Flow](https://reactflow.dev/) via `@xyflow/react`
- [Tailwind CSS](https://tailwindcss.com/) 4
- [Groq](https://groq.com/) for the optional AI advisor

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

Before opening a pull request, run:

```bash
npm run lint
npm run build
```

## Deployment

Archwise is a Next.js application and can be deployed to a Next.js-compatible host such as [Vercel](https://vercel.com/).

1. Fork this repository or import it into your Git provider.
2. Create a new project in your hosting provider and select the repository.
3. Keep the detected Next.js build settings.
4. Add `GROQ_API_KEY` and optionally `GROQ_MODEL` as environment variables if you want the AI advisor.
5. Deploy.

The core workbench does not need a database or environment variables. The AI advisor will need a valid server-side Groq API key.

## Contributing

Issues, ideas, and pull requests are welcome. If you are proposing a change to the estimator, please document the assumptions behind it and add tests where appropriate. Clear explanations of model limitations are just as important as the numbers themselves.

## License

No license has been added yet. Until a license is included in this repository, the default copyright rules apply; please do not assume that the code is open for reuse or redistribution simply because the repository is public.
