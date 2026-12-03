# Spec 03: The letter. Design

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First draft, against requirements rev 0.1. |

## 1. Modules

| Module | Holds |
|---|---|
| `packages/records/src/letter.ts` | `buildLetter(bundle, claims): Letter` and `buildWaterRequest(bundle): WaterRequest | null`, pure; `letterText(letter)` gives the plain text |
| `packages/records/src/model-check.ts` | `checkModelText(text, records, scope, source): boolean` and `chooseText(model, template, records, scope, source): string` |
| `packages/records/src/words.ts` | `wordsPrompt(items)`, `parseWords(reply)`, and `handleWordsRoute(model, limiter, req)` with an injected `ModelClient` |
| `packages/web/app/api/words/route.ts` | the route: `BedrockRuntimeClient` and `ConverseCommand` behind `ModelClient` |
| `packages/web/src/Letter.tsx` | the letter, the request, copy and print |

```ts
interface Letter { sections: { heading: string; lines: string[] }[] }
interface ModelClient { converse(system: string, user: string, signal: AbortSignal): Promise<string> }
```

## 2. The model check

`checkModelText` reuses spec 01's `numbersAndDates`, `recordTokens`, `BANNED_WORDS` and `BUILDING_PHRASES`:

1. Reject when longer than 400 characters, empty, or holding "!", an emoji, a control character, a Unicode dash other than U+002D, or a Cf character.
2. Reject when `BANNED_WORDS` matches, or `BUILDING_PHRASES` matches and the scope is not "address" or "point".
3. Reject a water line without "likely serve".
4. Reject when `numbersAndDates(text)` is not a subset of `recordTokens(records)`.

`chooseText` returns the model text when it passes, else the template, whole.

## 3. The words route

- Request: `{ items: [{ id, scope, source, line, record }] }`, at most 40 items and 32 KB.
- The system prompt says: write one calm, plain sentence per item, state only values in the record, use the item's scope words, never use the words in H4, no exclamation marks, and answer with JSON `{ "<id>": "<sentence>" }`.
- `parseWords` reads the first JSON object in the reply. Any id not asked for is dropped.
- The route runs `chooseText` on each sentence before it answers, and the page runs it again on what it receives.
- Budget: 8 seconds, by `AbortSignal`. Failure returns `{ words: {} }`, so the page shows templates.
- Bedrock region: `WHTH_BEDROCK_REGION`, default `us-east-1`. Credentials come from the Amplify compute role.

## 4. Testing

| Id | Test file |
|---|---|
| P03.1, P03.2 | `packages/records/test/model-check.test.ts` |
| P03.3, P03.4, P03.5 | `packages/records/test/letter.test.ts` |
| 03:4.7 | `packages/records/test/words.test.ts` with a fake `ModelClient` |
