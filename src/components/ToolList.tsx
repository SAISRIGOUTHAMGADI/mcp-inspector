import type { Tool } from "../types";

type Props = {
  tools: Tool[];
  selected: string | null;
  onSelect: (name: string) => void;
};

export function ToolList({ tools, selected, onSelect }: Props) {
  if (tools.length === 0) {
    return <p className="muted pad">Connect to a server to list its tools.</p>;
  }
  return (
    <ul className="tool-list">
      {tools.map((tool) => (
        <li key={tool.name}>
          <button
            className={`tool-item ${selected === tool.name ? "active" : ""}`}
            onClick={() => onSelect(tool.name)}
          >
            <span className="tool-name">{tool.name}</span>
            {tool.description && <span className="tool-desc">{tool.description}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
