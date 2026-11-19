// Tests never call the network or Bedrock. Any fetch from a test fails loudly; use recorded fixtures instead.
globalThis.fetch = (async (input: unknown) => {
  throw new Error(`network call in a test: ${String(input)}. Use a recorded fixture.`);
}) as typeof fetch;
