import { useState } from "react";
import { connect, invoke } from "./api";
import type { StreamEvent, Tool } from "./types";
import { ConnectBar } from "./components/ConnectBar";
import { ToolList } from "./components/ToolList";
import { ToolForm } from "./components/ToolForm";
import { ResultPanel } from "./components/ResultPanel";
import "./App.css";

export default function App() {
  const [target, setTarget] = useState<string>("demo");
  const [tools, setTools] = useState<Tool[]>([]);
  const [transport, setTransport] = useState<string | undefined>();
  const [selected, setSelected] = useState<string | null>(null);

  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  const [events, setEvents] = useState<StreamEvent[]>([]);
  const [busy, setBusy] = useState(false);

  const doConnect = async (t: string) => {
    setConnecting(true);
    setConnectError(null);
    setTools([]);
    setSelected(null);
    setEvents([]);
    try {
      const res = await connect(t);
      setTarget(t);
      setTools(res.tools);
      setTransport(res.transport);
      setSelected(res.tools[0]?.name ?? null);
    } catch (err) {
      setConnectError(err instanceof Error ? err.message : String(err));
    } finally {
      setConnecting(false);
    }
  };

  const doInvoke = async (toolName: string, args: Record<string, unknown>) => {
    setBusy(true);
    setEvents([]);
    try {
      await invoke({ target, toolName, args }, (e) => setEvents((prev) => [...prev, e]));
    } catch (err) {
      setEvents((prev) => [...prev, { type: "error", data: { message: String(err) } }]);
    } finally {
      setBusy(false);
    }
  };

  const activeTool = tools.find((t) => t.name === selected) ?? null;

  return (
    <div className="app">
      <header className="app-header">
        <h1>MCP Inspector</h1>
        <p className="tagline">
          Connect to any Model Context Protocol server, browse its tools, and invoke them with a
          form generated from each tool&rsquo;s JSON Schema — responses stream back live.
        </p>
        <ConnectBar
          connecting={connecting}
          connected={tools.length > 0}
          transport={transport}
          onConnect={doConnect}
        />
        {connectError && <div className="form-error">{connectError}</div>}
      </header>

      <main className="columns">
        <section className="col col-tools">
          <h2 className="col-title">Tools</h2>
          <ToolList tools={tools} selected={selected} onSelect={setSelected} />
        </section>

        <section className="col col-form">
          {activeTool ? (
            <ToolForm
              key={activeTool.name}
              tool={activeTool}
              busy={busy}
              onInvoke={(args) => doInvoke(activeTool.name, args)}
            />
          ) : (
            <p className="muted pad">Select a tool to build a call.</p>
          )}
        </section>

        <section className="col col-result">
          <ResultPanel events={events} busy={busy} />
        </section>
      </main>
    </div>
  );
}
