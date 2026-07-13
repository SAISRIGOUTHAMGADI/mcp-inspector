import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { buildDemoServer } from "./demoServer.js";

export type ConnectResult = {
  client: Client;
  close: () => Promise<void>;
  transport: string;
};

/**
 * Connect an MCP client to a target.
 *   target === "demo"  -> the built-in demo server, wired in-process (no network).
 *   target === <url>   -> a remote server over Streamable HTTP, falling back to SSE.
 *
 * The connection is short-lived: callers list or invoke, then close().
 */
export async function connectClient(
  target: string,
  headers?: Record<string, string>
): Promise<ConnectResult> {
  const client = new Client({ name: "mcp-inspector", version: "1.0.0" });

  if (target === "demo") {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = buildDemoServer();
    await server.connect(serverTransport);
    await client.connect(clientTransport);
    return {
      client,
      transport: "in-memory",
      close: async () => {
        await client.close();
        await server.close();
      },
    };
  }

  const url = new URL(target);
  const requestInit = headers ? { headers } : undefined;

  // Prefer the current Streamable HTTP transport; fall back to legacy SSE.
  try {
    const transport = new StreamableHTTPClientTransport(url, { requestInit });
    await client.connect(transport);
    return { client, transport: "streamable-http", close: () => client.close() };
  } catch {
    const transport = new SSEClientTransport(url, { requestInit });
    await client.connect(transport);
    return { client, transport: "sse", close: () => client.close() };
  }
}
