import { assertAlmostEquals } from "jsr:@std/assert@1";
import { costOf } from "./prices.ts";

Deno.test("coste con precios oficiales", () => {
  assertAlmostEquals(costOf("claude-opus-5-5", { input_tokens: 1_000_000, output_tokens: 1_000_000 }), 24);
  assertAlmostEquals(costOf("claude-sonnet-5-5", { input_tokens: 20_000, output_tokens: 3_000, cache_read_input_tokens: 10_000 }), 0.071);
});

Deno.test("modelo desconocido nunca infravalora", () => {
  assertAlmostEquals(costOf("otro", { input_tokens: 1_000_000, output_tokens: 0 }), 5);
});
