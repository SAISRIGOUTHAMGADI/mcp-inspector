import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectClient } from "./mcpClient.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT) || 8787;

/** List the tools a target MCP server exposes. */
app.post("/api/connect", async (req, res) => {
  const { target, headers } = req.body ?? {};
  if (typeof target !== "string" || !target) {
    return res.status(400).json({ error: "Missing 'target' (use 'demo' or a server URL)." });
  }
  let conn;
  try {
    conn = await connectClient(target, headers);
    const { tools } = await conn.client.listTools();
    const serverInfo = conn.client.getServerVersion();
    res.json({ transport: conn.transport, serverInfo, tools });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : String(err) });
  } finally {
    await conn?.close().catch(() => {});
  }
});

/** Invoke a tool, streaming lifecycle status + result over SSE. */
app.post("/api/invoke", async (req, res) => {
  const { target, toolName, args, headers } = req.body ?? {};

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const started = Date.now();
  let conn;
  try {
    send("status", { phase: "connecting", target });
    conn = await connectClient(target, headers);
    send("status", { phase: "connected", transport: conn.transport, atMs: Date.now() - started });

    send("status", { phase: "calling", toolName });
    const callStarted = Date.now();
    const result = await conn.client.callTool({ name: toolName, arguments: args ?? {} });
    const latencyMs = Date.now() - callStarted;

    send("result", { content: result.content, isError: result.isError ?? false, latencyMs });
    send("done", { totalMs: Date.now() - started });
  } catch (err) {
    send("error", { message: err instanceof Error ? err.message : String(err) });
  } finally {
    await conn?.close().catch(() => {});
    res.end();
  }
});

// Serve the built frontend in production (Cloud Run runs one container).
const distDir = path.resolve(__dirname, "../dist");
app.use(express.static(distDir));
app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(distDir, "index.html")));

app.listen(PORT, () => {
  console.log(`mcp-inspector server listening on :${PORT}`);
});
