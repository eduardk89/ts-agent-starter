/**
 * Core type definitions for the agent runtime.
 *
 * The design goal is a tiny, provider-agnostic contract: an {@link LLM} decides
 * which {@link Tool}s to call, the {@link Agent} executes them, and the loop
 * continues until the model returns a final answer.
 */

/** A request from the model to invoke a tool with the given arguments. */
export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

/** A unit of work the agent can perform on the model's behalf. */
export interface Tool {
  /** Unique, snake_case name the model refers to. */
  name: string;
  /** Human-readable description the model uses to decide when to call it. */
  description: string;
  /** JSON-schema-style property map describing the accepted arguments. */
  parameters: Record<string, unknown>;
  /** Execute the tool. May be sync or async; must resolve to a string. */
  run(args: Record<string, unknown>): Promise<string> | string;
}

export type Role = "system" | "user" | "assistant" | "tool";

/** A single entry in the conversation transcript. */
export interface Message {
  role: Role;
  content: string;
  /** Present on assistant turns that request tool execution. */
  toolCalls?: ToolCall[];
  /** Present on tool turns, linking the result back to its call. */
  toolCallId?: string;
}

/** The model's decision for one step: either a final answer or tool calls. */
export interface LLMResponse {
  content: string;
  toolCalls?: ToolCall[];
}

/** Provider-agnostic chat interface. Implemented by MockLLM and OpenAILLM. */
export interface LLM {
  complete(messages: Message[], tools: Tool[]): Promise<LLMResponse>;
}
