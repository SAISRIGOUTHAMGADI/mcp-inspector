import { useState } from "react";

type Props = {
  connecting: boolean;
  connected: boolean;
  transport?: string;
  onConnect: (target: string) => void;
};

export function ConnectBar({ connecting, connected, transport, onConnect }: Props) {
  const [target, setTarget] = useState("demo");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (target.trim()) onConnect(target.trim());
  };

  return (
    <form className="connect-bar" onSubmit={submit}>
      <input
        className="target-input"
        value={target}
        onChange={(e) => setTarget(e.target.value)}
        placeholder="demo  or  https://your-mcp-server/mcp"
        spellCheck={false}
      />
      <button type="button" className="chip" onClick={() => setTarget("demo")}>
        use demo
      </button>
      <button type="submit" className="connect-btn" disabled={connecting}>
        {connecting ? "Connecting…" : "Connect"}
      </button>
      {connected && (
        <span className="badge" title="active transport">
          ● {transport}
        </span>
      )}
    </form>
  );
}
