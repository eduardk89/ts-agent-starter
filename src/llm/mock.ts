import type { LLM, LLMResponse, Message, Tool } from "../types.js";

/**
 * A deterministic, offline LLM used for demos and tests.
 *
 * It inspects the latest user message and picks a tool using simple heuristics,
 * then summarises the tool result into a final answer. This lets the full
 * agent loop run with no API key or network. Swap it for {@link OpenAILLM}
 * (see ./openai.ts) to talk to a real model.
 */
export class MockLLM implements LLM {
  async complete(messages: Message[], tools: Tool[]): Promise<LLMResponse> {
    const reversed = [...messages].reverse();
    const lastToolResult = reversed.find((m) => m.role === "tool");
    const lastUser = reversed.find((m) => m.role === "user");
    const text = lastUser?.content ?? "";

    // Once a tool has produced a result, compose the final answer.
    if (lastToolResult) {
      return { content: `Done. Result: ${lastToolResult.content}` };
    }

    const has = (name: string) => tools.some((t) => t.name === name);

    if (/\d\s*[-+*/]\s*\d/.test(text) && has("calculator")) {
      // Grab the contiguous math span: from the first number/operator/paren
      // to the last, ignoring the surrounding natural language.
      const expression = (text.match(/[-+*/().\d\s]*\d[-+*/().\d\s]*/)?.[0] ?? "").trim();
      return { content: "", toolCalls: [call("calculator", { expression })] };
    }
    if (/\b(time|date|now|clock)\b/i.test(text) && has("current_time")) {
      return { content: "", toolCalls: [call("current_time", {})] };
    }
    if (/\b(count|words?)\b/i.test(text) && has("word_count")) {
      return { content: "", toolCalls: [call("word_count", { text })] };
    }

    return { content: `I don't have a tool for that. You said: "${text}"` };
  }
}

let counter = 0;
function call(name: string, args: Record<string, unknown>) {
  return { id: `call_${++counter}`, name, arguments: args };
}
