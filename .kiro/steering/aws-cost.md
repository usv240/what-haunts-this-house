---
inclusion: fileMatch
fileMatchPattern: ["infra/**", "packages/lambda/**", "packages/records/src/words.ts", "packages/records/src/limits.ts", "packages/records/src/handlers.ts"]
---

# AWS cost rules

The function URL is public. Anyone can call it. These rules keep its worst hour under 0.50 US dollars.

- Keep reserved concurrency at 2, the timeout at 15 seconds, CORS to https://usv240.github.io only, and the log group at 1 day.
- Keep the system log level at WARN, so Lambda writes no start, end or report line per call.
- Every route refuses a body over its cap before any work: `MAX_BODY_BYTES` for records and claims, `MAX_WORDS_BYTES` 8,192 and `MAX_WORDS_ITEMS` 21 for words.
- At most `WORDS_PER_INSTANCE`, 1 words request per instance per minute, reaches Bedrock. `MODEL_MAX_TOKENS` caps each reply at 1,000 tokens.
- A change to any of these, to the memory size or to the model, must keep `packages/lambda/test/cost.test.ts` green. That test computes the worst hour from the constants and the template.
- Write each price next to its constant with where it came from: the AWS Price List API for Lambda, third-party listings for Claude Haiku 5.5 until the Price List API has it.
- The role allows `bedrock:InvokeModel` on one inference profile and its model only, and log writes on its own group. No wildcard resource, no managed policy.
- Never put the budget address, an account id or a key in the repository. The address is a deploy parameter.
