import type { Tool } from "./types.js";

/**
 * Evaluate a basic arithmetic expression with a small recursive-descent
 * parser. We deliberately avoid `eval`/`Function` so untrusted input can never
 * execute arbitrary code — only +, -, *, /, parentheses and numbers are valid.
 */
export function evalArithmetic(input: string): number {
  const s = input.replace(/\s+/g, "");
  let pos = 0;

  const peek = (): string => s[pos] ?? "";

  function parseExpr(): number {
    let value = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = s[pos++];
      const rhs = parseTerm();
      value = op === "+" ? value + rhs : value - rhs;
    }
    return value;
  }

  function parseTerm(): number {
    let value = parseFactor();
    while (peek() === "*" || peek() === "/") {
      const op = s[pos++];
      const rhs = parseFactor();
      value = op === "*" ? value * rhs : value / rhs;
    }
    return value;
  }

  function parseFactor(): number {
    if (peek() === "(") {
      pos++;
      const value = parseExpr();
      if (peek() !== ")") throw new Error("expected ')'");
      pos++;
      return value;
    }
    if (peek() === "-") {
      pos++;
      return -parseFactor();
    }
    const start = pos;
    while (pos < s.length && /[\d.]/.test(s[pos] ?? "")) pos++;
    if (pos === start) throw new Error("expected a number");
    return Number.parseFloat(s.slice(start, pos));
  }

  const result = parseExpr();
  if (pos !== s.length) throw new Error(`unexpected token '${peek()}'`);
  return result;
}

export const calculator: Tool = {
  name: "calculator",
  description: "Evaluate a basic arithmetic expression (+, -, *, / and parentheses).",
  parameters: {
    expression: { type: "string", description: "e.g. (2 + 3) * 4" },
  },
  run({ expression }) {
    return String(evalArithmetic(String(expression ?? "")));
  },
};

export const currentTime: Tool = {
  name: "current_time",
  description: "Return the current UTC time in ISO-8601 format.",
  parameters: {},
  run() {
    return new Date().toISOString();
  },
};

export const wordCount: Tool = {
  name: "word_count",
  description: "Count the number of words in a piece of text.",
  parameters: {
    text: { type: "string", description: "The text to analyse" },
  },
  run({ text }) {
    const words = String(text ?? "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return String(words.length);
  },
};

/** Convenience bundle of the built-in example tools. */
export const defaultTools: Tool[] = [calculator, currentTime, wordCount];
