import { useState } from "react";
import type { JSONSchema, Tool } from "../types";

type Props = {
  tool: Tool;
  busy: boolean;
  onInvoke: (args: Record<string, unknown>) => void;
};

/** What kind of input a single property should render as. */
type FieldKind = "number" | "boolean" | "enum" | "string" | "json";

function kindOf(schema: JSONSchema): FieldKind {
  if (schema.enum) return "enum";
  if (schema.type === "number" || schema.type === "integer") return "number";
  if (schema.type === "boolean") return "boolean";
  if (schema.type === "string") return "string";
  return "json"; // objects, arrays, or anything unmodeled -> raw JSON textarea
}

/** Seed the form state from each property's default (or a sensible blank). */
function initialValues(props: Record<string, JSONSchema>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [name, schema] of Object.entries(props)) {
    if (schema.default !== undefined) out[name] = schema.default;
    else if (kindOf(schema) === "boolean") out[name] = false;
    else out[name] = "";
  }
  return out;
}

export function ToolForm({ tool, busy, onInvoke }: Props) {
  const properties = tool.inputSchema.properties ?? {};
  const required = new Set(tool.inputSchema.required ?? []);

  // Seed once on mount. The parent remounts this component with key={tool.name}
  // when the selected tool changes, so this re-seeds for each new tool.
  const [values, setValues] = useState<Record<string, unknown>>(() => initialValues(properties));
  const [error, setError] = useState<string | null>(null);

  const setField = (name: string, value: unknown) =>
    setValues((v) => ({ ...v, [name]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const args = coerce(properties, values, required);
      onInvoke(args);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const names = Object.keys(properties);

  return (
    <form className="tool-form" onSubmit={submit}>
      <div className="tool-form-head">
        <h2>{tool.title ?? tool.name}</h2>
        {tool.description && <p className="muted">{tool.description}</p>}
      </div>

      {names.length === 0 && <p className="muted">This tool takes no arguments.</p>}

      {names.map((name) => {
        const schema = properties[name];
        const kind = kindOf(schema);
        const isReq = required.has(name);
        return (
          <label key={name} className="field">
            <span className="field-label">
              {name}
              {isReq && <span className="req">*</span>}
              <span className="field-type">{schema.enum ? "enum" : schema.type ?? "json"}</span>
            </span>
            {schema.description && <span className="field-desc">{schema.description}</span>}
            <FieldInput
              kind={kind}
              schema={schema}
              value={values[name]}
              onChange={(v) => setField(name, v)}
              disabled={busy}
            />
          </label>
        );
      })}

      {error && <div className="form-error">{error}</div>}

      <button type="submit" disabled={busy} className="invoke-btn">
        {busy ? "Invoking…" : `Invoke ${tool.name}`}
      </button>
    </form>
  );
}

function FieldInput({
  kind,
  schema,
  value,
  onChange,
  disabled,
}: {
  kind: FieldKind;
  schema: JSONSchema;
  value: unknown;
  onChange: (v: unknown) => void;
  disabled: boolean;
}) {
  switch (kind) {
    case "number":
      return (
        <input
          type="number"
          value={value as number | string}
          min={schema.minimum}
          max={schema.maximum}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "boolean":
      return (
        <input
          type="checkbox"
          checked={Boolean(value)}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
      );
    case "enum":
      return (
        <select value={value as string} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
          {(schema.enum ?? []).map((opt) => (
            <option key={String(opt)} value={String(opt)}>
              {String(opt)}
            </option>
          ))}
        </select>
      );
    case "json":
      return (
        <textarea
          rows={4}
          value={value as string}
          disabled={disabled}
          placeholder='{ "key": "value" }'
          onChange={(e) => onChange(e.target.value)}
        />
      );
    default:
      return (
        <input
          type="text"
          value={value as string}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}

/**
 * Convert raw form state into a typed arguments object the tool will accept:
 * numbers parsed, JSON fields parsed, empty optional fields dropped, and
 * missing required fields reported.
 */
function coerce(
  props: Record<string, JSONSchema>,
  values: Record<string, unknown>,
  required: Set<string>
): Record<string, unknown> {
  const args: Record<string, unknown> = {};
  for (const [name, schema] of Object.entries(props)) {
    const raw = values[name];
    const kind = kindOf(schema);
    const empty = raw === "" || raw === undefined || raw === null;

    if (empty) {
      if (required.has(name)) throw new Error(`"${name}" is required.`);
      continue;
    }

    if (kind === "number") {
      const n = Number(raw);
      if (Number.isNaN(n)) throw new Error(`"${name}" must be a number.`);
      args[name] = n;
    } else if (kind === "json") {
      try {
        args[name] = JSON.parse(raw as string);
      } catch {
        throw new Error(`"${name}" must be valid JSON.`);
      }
    } else {
      args[name] = raw;
    }
  }
  return args;
}
