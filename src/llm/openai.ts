import type { LLM, LLMResponse, Message, Tool } from "../types.js";

/**
 * Minimal OpenAI Chat Completions adapter built on the runtime's global
 * `fetch` (Node 18+), so it adds no dependencies. It maps our {@link Tool}
 * list to OpenAI's function-tool format and parses `tool_calls` back into our
 * {@link LLMResponse} shape.
 *
 * Usage:
 *   const llm = new OpenAILLM();      // reads OPENAI_API_KEY
 *   const agent = new Agent({ llm, tools: defaultTools });
 */
export class OpenAILLM implements LLM {
  constructor(
    private readonly apiKey: string = process.env.OPENAI_API_KEY ?? "",
    private readonly model: string = process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
  ) {}

  async complete(messages: Message[], tools: Tool[]): Promise<LLMResponse> {
    if (!this.apiKey) throw new Error("OPENAI_API_KEY is not set");

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: messages.map(toOpenAIMessage),
        tools: tools.length ? tools.map(toOpenAITool) : undefined,
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenAI request failed (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as OpenAIResponse;
    const choice = data.choices?.[0]?.message ?? { content: "" };
    const toolCalls = (choice.tool_calls ?? []).map((c) => ({
      id: c.id,
      name: c.function.name,
      arguments: safeParse(c.function.arguments),
    }));

    return {
      content: choice.content ?? "",
      toolCalls: toolCalls.length ? toolCalls : undefined,
    };
  }
}

function toOpenAITool(tool: Tool) {
  return {
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: { type: "object", properties: tool.parameters },
    },
  };
}

function toOpenAIMessage(m: Message) {
  if (m.role === "tool") {
    return { role: "tool", content: m.content, tool_call_id: m.toolCallId };
  }
  if (m.role === "assistant" && m.toolCalls?.length) {
    return {
      role: "assistant",
      content: m.content || null,
      tool_calls: m.toolCalls.map((c) => ({
        id: c.id,
        type: "function",
        function: { name: c.name, arguments: JSON.stringify(c.arguments) },
      })),
    };
  }
  return { role: m.role, content: m.content };
}

function safeParse(raw: string): Record<string, unknown> {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

interface OpenAIResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: Array<{
        id: string;
        function: { name: string; arguments: string };
      }>;
    };
  }>;
}
