import { Agent } from "./agent.js";
import { defaultTools } from "./tools.js";
import { MockLLM } from "./llm/mock.js";

/**
 * Runnable demo: wires the agent to the offline MockLLM and the built-in tools,
 * then asks a few questions. Run with `npm run dev`.
 *
 * To use a real model instead, swap MockLLM for OpenAILLM:
 *
 *   import { OpenAILLM } from "./llm/openai.js";
 *   const agent = new Agent({ llm: new OpenAILLM(), tools: defaultTools });
 */
async function main(): Promise<void> {
  const agent = new Agent({
    llm: new MockLLM(),
    tools: defaultTools,
    onStep: (event) => {
      if (event.type === "tool_call") {
        console.log(`  -> ${event.call.name}(${JSON.stringify(event.call.arguments)})`);
      } else if (event.type === "tool_result") {
        console.log(`  <- ${event.name} => ${event.result}`);
      }
    },
  });

  const queries = [
    "What is (2 + 3) * 4?",
    "What time is it right now?",
    "Count the words in this short sentence please",
  ];

  for (const query of queries) {
    console.log(`\nUser:  ${query}`);
    const answer = await agent.run(query);
    console.log(`Agent: ${answer}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
