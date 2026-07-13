// Shared types mirroring what the backend returns.

export type JSONSchema = {
  type?: string;
  description?: string;
  title?: string;
  properties?: Record<string, JSONSchema>;
  required?: string[];
  enum?: (string | number)[];
  default?: unknown;
  items?: JSONSchema;
  minimum?: number;
  maximum?: number;
};

export type Tool = {
  name: string;
  title?: string;
  description?: string;
  inputSchema: JSONSchema;
};

export type ServerInfo = { name: string; version: string };

export type ConnectResponse = {
  transport: string;
  serverInfo?: ServerInfo;
  tools: Tool[];
};

export type ContentBlock = { type: string; text?: string; [k: string]: unknown };

export type StreamEvent =
  | { type: "status"; data: { phase: string; transport?: string; atMs?: number; toolName?: string; target?: string } }
  | { type: "result"; data: { content: ContentBlock[]; isError: boolean; latencyMs: number } }
  | { type: "done"; data: { totalMs: number } }
  | { type: "error"; data: { message: string } };

export type InvokeRequest = {
  target: string;
  toolName: string;
  args: Record<string, unknown>;
  headers?: Record<string, string>;
};
