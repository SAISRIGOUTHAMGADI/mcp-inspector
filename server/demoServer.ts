import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

/**
 * A small in-process MCP server used as the zero-setup demo target.
 * Its tools are deliberately chosen to cover each JSON Schema field type
 * the inspector's auto-generated form has to render: number, string,
 * enum (-> dropdown), and boolean (-> checkbox).
 */
export function buildDemoServer(): McpServer {
  const server = new McpServer({
    name: "mcp-inspector-demo",
    version: "1.0.0",
  });

  server.registerTool(
    "add",
    {
      title: "Add two numbers",
      description: "Adds two numbers and returns the sum.",
      inputSchema: {
        a: z.number().describe("First addend"),
        b: z.number().describe("Second addend"),
      },
    },
    async ({ a, b }) => ({
      content: [{ type: "text", text: `${a} + ${b} = ${a + b}` }],
    })
  );

  server.registerTool(
    "echo",
    {
      title: "Echo",
      description: "Repeats the message back, optionally shouting.",
      inputSchema: {
        message: z.string().describe("Text to echo back"),
        shout: z.boolean().default(false).describe("Uppercase the output"),
      },
    },
    async ({ message, shout }) => ({
      content: [{ type: "text", text: shout ? message.toUpperCase() : message }],
    })
  );

  server.registerTool(
    "roll_dice",
    {
      title: "Roll dice",
      description: "Rolls a number of dice and reports each result and the total.",
      inputSchema: {
        count: z.number().int().min(1).max(20).default(1).describe("How many dice"),
        sides: z.number().int().min(2).max(100).default(6).describe("Sides per die"),
      },
    },
    async ({ count, sides }) => {
      const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
      const total = rolls.reduce((s, r) => s + r, 0);
      return {
        content: [{ type: "text", text: `Rolls: [${rolls.join(", ")}]  Total: ${total}` }],
      };
    }
  );

  server.registerTool(
    "get_forecast",
    {
      title: "Get forecast (mock)",
      description: "Returns a mock weather forecast for a city in the chosen units.",
      inputSchema: {
        city: z.string().describe("City name"),
        units: z.enum(["celsius", "fahrenheit"]).default("celsius").describe("Temperature units"),
      },
    },
    async ({ city, units }) => {
      const c = 18 + (city.length % 10);
      const temp = units === "celsius" ? c : Math.round((c * 9) / 5 + 32);
      const unit = units === "celsius" ? "°C" : "°F";
      return {
        content: [{ type: "text", text: `${city}: ${temp}${unit}, partly cloudy (mock data).` }],
      };
    }
  );

  return server;
}
