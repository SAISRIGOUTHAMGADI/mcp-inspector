import type { StreamEvent } from "../types";

type Props = {
  events: StreamEvent[];
  busy: boolean;
};

export function ResultPanel({ events, busy }: Props) {
  if (events.length === 0 && !busy) {
    return <p className="muted pad">Invoke a tool to see the streamed response here.</p>;
  }

  const result = events.find((e) => e.type === "result");
  const error = events.find((e) => e.type === "error");
  const done = events.find((e) => e.type === "done");

  return (
    <div className="result-panel">
      <h3>Stream</h3>
      <ol className="timeline">
        {events.map((e, i) => (
          <li key={i} className={`tl-${e.type}`}>
            <span className="tl-dot" />
            <span className="tl-text">{describe(e)}</span>
          </li>
        ))}
        {busy && !done && (
          <li className="tl-status pending">
            <span className="tl-dot" />
            <span className="tl-text">waiting…</span>
          </li>
        )}
      </ol>

      {result && result.type === "result" && (
        <div className="result-body">
          <div className="result-head">
            <h3>Result</h3>
            <span className={`latency ${result.data.isError ? "err" : ""}`}>
              {result.data.latencyMs} ms
            </span>
          </div>
          {result.data.content.map((block, i) => (
            <pre key={i} className="content-block">
              {block.type === "text" ? block.text : JSON.stringify(block, null, 2)}
            </pre>
          ))}
        </div>
      )}

      {error && error.type === "error" && <div className="form-error">{error.data.message}</div>}
    </div>
  );
}

function describe(e: StreamEvent): string {
  switch (e.type) {
    case "status":
      if (e.data.phase === "connecting") return `connecting to ${e.data.target}`;
      if (e.data.phase === "connected") return `connected via ${e.data.transport} (${e.data.atMs} ms)`;
      if (e.data.phase === "calling") return `calling ${e.data.toolName}`;
      return e.data.phase;
    case "result":
      return `result received (${e.data.latencyMs} ms)`;
    case "done":
      return `done — ${e.data.totalMs} ms total`;
    case "error":
      return `error: ${e.data.message}`;
  }
}
