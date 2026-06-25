# ts-agent-starter

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node-18%2B-339933?logo=node.js&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

A minimal, **dependency-free** TypeScript framework for building tool-calling AI
agents. It implements the core ReAct loop — *the model decides which tools to
call, the runtime executes them and feeds results back* — in a few small,
readable files, with a provider-agnostic LLM interface.

It ships with an **offline `MockLLM`** so the whole loop runs with no API key,
plus a tiny **OpenAI adapter** to swap in a real model.

## Why

Most agent frameworks are large and opinionated. This is the opposite: a clear
reference you can read in ten minutes and extend. Useful as a starting point, a
teaching aid, or a base for an MCP-style tool server.

## Quick start

```bash
npm install
npm run dev
```

Output:

```
User:  What is (2 + 3) * 4?
  -> calculator({"expression":"(2 + 3) * 4"})
  <- calculator => 20
Agent: Done. Result: 20

User:  What time is it right now?
  -> current_time({})
  <- current_time => 2026-06-25T09:00:00.000Z
Agent: Done. Result: 2026-06-25T09:00:00.000Z
```

## Architecture

```
 user input
     │
     ▼
 ┌────────┐   complete(messages, tools)   ┌──────────────┐
 │ Agent  │ ────────────────────────────▶ │ LLM (Mock /  │
 │ (loop) │ ◀──────────────────────────── │  OpenAI)     │
 └────────┘     answer | tool calls        └──────────────┘
     │
     │ for each tool call
     ▼
 ┌────────┐
 │ Tools  │  calculator · current_time · word_count · (your own)
 └────────┘
```

- **`Agent`** (`src/agent.ts`) — the reason/act loop with a step budget and
  streamed progress events.
- **`LLM`** (`src/types.ts`) — a one-method interface. `MockLLM` runs offline;
  `OpenAILLM` calls the Chat Completions API via the built-in `fetch`.
- **`Tool`** — `{ name, description, parameters, run() }`. Add your own by
  implementing the interface.

## Add a tool

```ts
import type { Tool } from "./types.js";

export const reverse: Tool = {
  name: "reverse",
  description: "Reverse a string.",
  parameters: { text: { type: "string", description: "Text to reverse" } },
  run: ({ text }) => String(text).split("").reverse().join(""),
};
```

Pass it to the agent: `new Agent({ llm, tools: [...defaultTools, reverse] })`.

## Use a real model

```ts
import { Agent } from "./agent.js";
import { OpenAILLM } from "./llm/openai.js";
import { defaultTools } from "./tools.js";

const agent = new Agent({ llm: new OpenAILLM(), tools: defaultTools });
console.log(await agent.run("What is 19 * 23?"));
```

```bash
export OPENAI_API_KEY=sk-...
npm run dev
```

## License

MIT © Eduard Kondratyev
