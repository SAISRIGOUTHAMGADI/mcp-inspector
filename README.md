# MCP Inspector

**▶ Live demo: https://mcp-inspector-656637324515.us-central1.run.app** — click *Connect* (target is `demo`), pick a tool, invoke it.

A web tool for inspecting **Model Context Protocol (MCP)** servers. Connect to any MCP
server, browse the tools it exposes, and invoke them through a form that is generated
automatically from each tool's JSON Schema — with the full call lifecycle and per-call
latency streamed back live.

Ships with a built-in demo MCP server, so you can try it end to end in ten seconds with
zero setup.

![MCP Inspector](docs/demo.png)

---

## Why

MCP servers describe their tools with JSON Schema, but there's no quick, visual way to poke
at one during development — you end up writing throwaway client scripts. MCP Inspector turns
any server into an interactive playground: point it at a URL, get a working form for every
tool, and watch calls execute with timing. It doubles as a reference for two things I work
with daily: **schema-driven UI generation** and **streaming server responses over SSE**.

## Features

- **Connect to any MCP server** by URL (Streamable HTTP transport, with automatic fallback to
  the legacy SSE transport), or use the bundled in-process demo server.
- **Auto-generated forms** — each tool's `inputSchema` is rendered into typed inputs
  (numbers, text, checkboxes, enum dropdowns, and a JSON editor for complex fields), with
  required-field validation and value coercion on submit.
- **Live streaming** — the invoke lifecycle (`connecting → connected → calling → result`) is
  streamed to the browser over Server-Sent Events and painted as a timeline, with connection
  and tool-call latency shown in milliseconds.
- **One process, one deploy** — in production a single Express server serves both the API and
  the built React app, so it drops onto Cloud Run (or any container host) as one service.

## Quick start

**Prerequisites:** Node.js 20+.

```bash
# 1. Install dependencies
npm install

# 2. Start the app (React dev server + API, with hot reload)
npm run dev

# 3. Open http://localhost:5173
#    Click "Connect" (target is "demo") → pick a tool → invoke it.
```

That's it. `npm run dev` runs the Vite dev server on port 5173 and the API on 8787; Vite
proxies `/api` to the backend automatically.

## Connecting to a real MCP server

In the target box, replace `demo` with a server URL, e.g.:

```
https://your-host.example.com/mcp
```

The backend connects with the current **Streamable HTTP** transport and falls back to the
older **SSE** transport if that fails. The MCP client runs server-side on purpose: browsers
can't speak the stdio transport and would be blocked by CORS when reaching remote servers, so
the Express layer acts as the client and the browser only ever talks to `/api`.

## How it works

```
Browser (React)                 Express server                MCP server
─────────────────               ──────────────                ──────────
ConnectBar / ToolList  ──POST──▶ /api/connect  ──MCP client──▶ listTools()
ToolForm (schema→form) ──POST──▶ /api/invoke   ──MCP client──▶ callTool()
ResultPanel (timeline) ◀──SSE──  text/event-stream (status, result, done)
```

- **`server/demoServer.ts`** — a small MCP server (built with the official SDK) exposing
  `add`, `echo`, `roll_dice`, and `get_forecast`. Chosen to cover every JSON Schema field
  type the form has to render.
- **`server/mcpClient.ts`** — connects an MCP client to the target: the demo server over an
  in-memory transport (no network), or a remote URL over Streamable HTTP / SSE.
- **`server/index.ts`** — Express with `/api/connect` (lists tools) and `/api/invoke` (streams
  the call over SSE). In production it also serves the built frontend.
- **`src/api.ts`** — consumes the SSE stream by reading the `fetch` response body as a stream
  and parsing frames as they arrive (a POST body rules out `EventSource`).
- **`src/components/ToolForm.tsx`** — maps a tool's JSON Schema to form inputs and coerces the
  values back to typed arguments on submit.

## Project structure

```
mcp-inspector/
├── server/            Express API + built-in demo MCP server (TypeScript, run with tsx)
│   ├── index.ts       /api/connect and /api/invoke (SSE)
│   ├── mcpClient.ts   connect to demo (in-process) or a remote MCP URL
│   └── demoServer.ts  the bundled demo server
├── src/               React + TypeScript frontend
│   ├── api.ts         connect() + SSE-streaming invoke()
│   ├── types.ts       shared types
│   ├── App.tsx        app shell and state
│   └── components/    ConnectBar, ToolList, ToolForm, ResultPanel
└── vite.config.ts     dev proxy: /api → :8787
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | React dev server (5173) + API (8787) with hot reload |
| `npm run build` | Build the frontend to `dist/` |
| `npm start` | Run the production server (serves `dist/` + `/api` on `$PORT`, default 8787) |
| `npm run typecheck` | Type-check the frontend with `tsc` |
| `npm run lint` | Lint with oxlint |

## Deploy (Google Cloud Run)

The app builds and runs as a single container, so it deploys straight from source:

```bash
gcloud run deploy mcp-inspector \
  --source . \
  --region us-central1 \
  --allow-unauthenticated
```

Cloud Run sets `PORT`; the server reads it and serves the built app and API from the same
process.

## Tech stack

React 19 · TypeScript · Vite · Node.js / Express 5 · Server-Sent Events ·
[`@modelcontextprotocol/sdk`](https://github.com/modelcontextprotocol/typescript-sdk) · Zod

## License

MIT
