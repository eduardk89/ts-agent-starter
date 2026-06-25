import type { LLM, Message, Tool, ToolCall } from "./types.js";

/** Events emitted as the agent reasons, so callers can stream progress. */
export type AgentEvent =
  | { type: "assistant"; content: string }
  | { type: "tool_call"; call: ToolCall }
  | { type: "tool_result"; name: string; result: string };

export interface AgentOptions {
  llm: LLM;
  tools: Tool[];
  systemPrompt?: string;
  /** Safety bound on the reason/act loop. Defaults to 8. */
  maxSteps?: number;
  onStep?: (event: AgentEvent) => void;
}

/**
 * A small ReAct-style agent: it asks the model what to do, runs any requested
 * tools, feeds the results back, and repeats until the model produces a final
 * answer or the step budget is exhausted.
 */
export class Agent {
  private readonly llm: LLM;
  private readonly tools: Map<string, Tool>;
  private readonly toolList: Tool[];
  private readonly systemPrompt: string;
  private readonly maxSteps: number;
  private readonly onStep?: (event: AgentEvent) => void;

  constructor(opts: AgentOptions) {
    this.llm = opts.llm;
    this.toolList = opts.tools;
    this.tools = new Map(opts.tools.map((t) => [t.name, t]));
    this.systemPrompt =
      opts.systemPrompt ??
      "You are a helpful assistant. Use the available tools whenever they help.";
    this.maxSteps = opts.maxSteps ?? 8;
    this.onStep = opts.onStep;
  }

  /** Run the agent against a single user input and return the final answer. */
  async run(userInput: string): Promise<string> {
    const messages: Message[] = [
      { role: "system", content: this.systemPrompt },
      { role: "user", content: userInput },
    ];

    for (let step = 0; step < this.maxSteps; step++) {
      const response = await this.llm.complete(messages, this.toolList);

      if (response.toolCalls && response.toolCalls.length > 0) {
        messages.push({
          role: "assistant",
          content: response.content,
          toolCalls: response.toolCalls,
        });

        for (const call of response.toolCalls) {
          this.onStep?.({ type: "tool_call", call });
          const result = await this.execute(call);
          this.onStep?.({ type: "tool_result", name: call.name, result });
          messages.push({ role: "tool", content: result, toolCallId: call.id });
        }
        continue;
      }

      this.onStep?.({ type: "assistant", content: response.content });
      return response.content;
    }

    throw new Error(`Agent did not finish within ${this.maxSteps} steps`);
  }

  private async execute(call: ToolCall): Promise<string> {
    const tool = this.tools.get(call.name);
    if (!tool) return `Error: unknown tool "${call.name}"`;
    try {
      return await tool.run(call.arguments);
    } catch (err) {
      return `Error running ${call.name}: ${(err as Error).message}`;
    }
  }
}
