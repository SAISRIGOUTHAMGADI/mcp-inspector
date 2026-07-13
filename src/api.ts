import type { ConnectResponse, InvokeRequest, StreamEvent } from "./types";

/** List the tools a target MCP server exposes. */
export async function connect(
  target: string,
  headers?: Record<string, string>
): Promise<ConnectResponse> {
  const res = await fetch("/api/connect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target, headers }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Connect failed (${res.status})`);
  }
  return res.json();
}

/**
 * Invoke a tool and consume the server's SSE stream.
 *
 * The backend returns text/event-stream over a normal POST response, so we
 * read the body as a stream, decode incrementally, and split on the blank
 * line that separates SSE frames. Each parsed frame is handed to onEvent as
 * it arrives, which is what makes the status timeline update live rather than
 * all at once at the end.
 */
export async function invoke(
  req: InvokeRequest,
  onEvent: (e: StreamEvent) => void
): Promise<void> {
  const res = await fetch("/api/invoke", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.body) throw new Error("No response stream from server.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const frame = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const evt = parseFrame(frame);
      if (evt) onEvent(evt);
    }
  }
}

/** Turn one raw SSE frame ("event: x\ndata: {...}") into a typed event. */
function parseFrame(frame: string): StreamEvent | null {
  let event = "message";
  let data = "";
  for (const line of frame.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data += line.slice(5).trim();
  }
  if (!data) return null;
  try {
    return { type: event, data: JSON.parse(data) } as StreamEvent;
  } catch {
    return null;
  }
}
