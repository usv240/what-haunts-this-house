# The server version: cost guards, the worst-case hour and how to redeploy it

Moved here from the README by spec 06 task 9.2. The README keeps a short summary and links here.

**Function URL:** https://lplzbyfhi47ami4wxwnw63hshe0taiwc.lambda-url.us-east-1.on.aws

It answers POST only, at `/api/records` (body `{"address": "..."}`), `/api/claims` (body `{"zip5": "..."}`) and `/api/words` (body `{"items": [...]}`). Browsers may call it from https://usv240.github.io only.

## Cost guards

Each setting is in `infra/template.json` or in the named constant in `packages/records/src/limits.ts` and `packages/records/src/words.ts`.

| Guard | Setting |
|---|---|
| Reserved concurrency | 2 (`ReservedConcurrentExecutions`). At most two requests run at once. |
| Timeout | 15 seconds per request (`Timeout`). The routes stop sooner: 9 seconds for records (`LOOKUP_BUDGET_MS`), 10 for claims (`CLAIMS_BUDGET_MS`), 8 for words (`WORDS_BUDGET_MS`). |
| Model output | At most 1,000 output tokens per call (`MODEL_MAX_TOKENS`). A reply cut short fails to parse, and the ghosts stay silent. |
| Words input | At most 8,192 bytes and 21 items per request (`MAX_WORDS_BYTES`, `MAX_WORDS_ITEMS`), refused with HTTP 400 before any model call. |
| Model calls | At most 1 words request per instance per minute reaches the model, from all clients together (`WORDS_PER_INSTANCE`). A second one gets HTTP 429, and the ghosts stay silent. |
| Logs | JSON log format with the system log level at WARN, so Lambda writes no start, end or report line per call. Kept for 1 day (`RetentionInDays`). |
| CORS | https://usv240.github.io only (`AllowOrigins`), POST, `content-type` header, no credentials. |
| Rate limits | 10 lookups or word requests per client IP and 10 claims requests per 60 second window (`RECORDS_PER_CLIENT`, `CLAIMS_PER_CLIENT`, `WINDOW_SECONDS`), keyed by a salted hash of the function URL's source IP. A sent `X-Forwarded-For` is ignored. |
| Budget | An AWS Budgets alert at 10 US dollars a month, at 80 percent of actual cost and 100 percent of forecast cost. The address is a deploy parameter, never in the repository. |
| Role | `bedrock:InvokeModel` on the `us.anthropic.claude-haiku-5-5` inference profile and on `anthropic.claude-haiku-5-5` through that profile only, plus `logs:CreateLogStream` and `logs:PutLogEvents` on its own log group. |

## The worst-case hour

If someone floods the function, the cost of one hour is worked out by `worstHour` in `packages/lambda/src/cost.ts` and checked by `packages/lambda/test/cost.test.ts` (it must stay under 0.50 US dollars). With the template's 2 instances and 512 MB, run on Dec 4, 2026:

| Part | US dollars | From |
|---|---|---|
| Bedrock | 0.185 | 120 model calls of at most 9,023 input and 1,000 output tokens |
| Lambda compute | 0.048 | 2 instances for the whole hour |
| Requests | 0.144 | 200 calls a second, above the 162 a second a burst reached on Dec 3, 2026 (`MEASURED_INVOCATIONS_PER_SECOND`; the burst is in `docs/agent-runs/power-aws-core-template-review-2026-12-03.md`) |
| Logs | 0.072 | one JSON line of about 200 bytes per call |
| Data out | 0.013 | 120 records replies of about 10 kB a minute per instance |
| Total | 0.462 | |

Before spec 05 the same function had no model call limit per instance, and the same code gives 30.98 US dollars for that hour, 30.63 of it Bedrock. The figure assumes nobody can make Lambda replace an instance at will: a new instance starts with a fresh limit.

### Where the prices come from

- Lambda arm64 compute and requests: the AWS Price List API for us-east-1, read through the AWS MCP server on Dec 3, 2026 (`AWSLambda`, usage types `Lambda-GB-Second-ARM` tier 1 and `Request-ARM`; spec 05 tasks.md notes).
- CloudWatch Logs ingestion and data out: the AWS pricing pages for us-east-1 (`packages/lambda/src/cost.ts`).
- Claude Haiku 5.5: the code uses 0.11 and 0.55 US dollars per million input and output tokens. Anthropic's pricing page, https://platform.claude.com/docs/en/about-claude/pricing, read on Dec 4, 2026, lists Claude Haiku 5.5 at $0.10 per million input tokens and $0.50 per million output tokens for prompts up to 100,000 tokens. The same page says that on Bedrock, regional and multi-region endpoints include a 10 percent premium over global endpoints, and that Amazon Bedrock sets its own prices. The function calls the US inference profile, so 0.11 and 0.55 are Anthropic's price with that premium. They are not read from an AWS price list: the AWS Price List API had no Claude Haiku 5.5 entry on Dec 3, 2026, and https://aws.amazon.com/bedrock/pricing/ returned no text naming Haiku 5.5 when fetched on Dec 4, 2026. So the dollar figures above are estimates.

## Redeploy it

Needs an AWS account with access to Claude Haiku 5.5 in Amazon Bedrock, and Node.js 22.18 or later. The template reserves 2 concurrent executions, and Lambda keeps 10 unreserved, so the account's concurrency quota must be at least 12. A new account at the default quota of 10 fails at create time.

```
npm ci
npm run build:lambda      # bundles packages/lambda into packages/lambda/dist/index.mjs
```

With the AWS SAM CLI:

```
sam deploy --template-file infra/template.json --stack-name what-haunts-this-house --resolve-s3 --capabilities CAPABILITY_IAM --parameter-overrides AlertEmail=<your existing budget address>
```

With the AWS CLI only (this is how it was deployed):

```
aws cloudformation package --template-file infra/template.json --s3-bucket <a bucket you own> --use-json --output-template-file infra/packaged.json
aws cloudformation deploy --template-file infra/packaged.json --stack-name what-haunts-this-house --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND --parameter-overrides AlertEmail=<your existing budget address>
aws cloudformation describe-stacks --stack-name what-haunts-this-house --query "Stacks[0].Outputs"
```

Leave out `AlertEmail` to make no budget. `infra/packaged.json` is ignored by git. To point a fork's static site at your function, set `WHTH_SERVER_URL` in `.github/workflows/pages.yml` and put your site's origin in `AllowOrigins` in `infra/template.json`.

## Amplify Hosting (second way)

`amplify.yml` builds the whole Next.js server version, page and routes, on Amplify Hosting. It needs the owner to connect the GitHub repository in the Amplify console, set the app root to `packages/web`, add a compute role with the Bedrock permission above, and, after the first deploy, check which `X-Forwarded-For` entry holds the viewer address (spec 01, 01:17.6). It is not deployed.
