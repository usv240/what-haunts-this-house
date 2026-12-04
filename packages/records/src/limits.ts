// Every named number from spec 01 (design section 3). No other module writes these as literals.
// Requirements.md rev 0.5 is the source of truth for each value.

/** Requirement 17: records route requests per client key per window. */
export const RECORDS_PER_CLIENT = 10;
/** Requirement 17: claims route requests per client key per window. */
export const CLAIMS_PER_CLIENT = 10;
/** Requirement 17: records route requests per server instance per window, all clients together. */
export const RECORDS_PER_INSTANCE = 120;
/** Requirement 17: the length of every fixed rate window. */
export const WINDOW_SECONDS = 60;
/** 05:3.2: words requests that reach the model, per server instance per window, all clients together. */
export const WORDS_PER_INSTANCE = 1;

/** 01:11.2 */
export const GEOCODER_BUDGET_MS = 5_000;
/** 01:11.3, each of sources 2 to 7. */
export const SOURCE_BUDGET_MS = 5_000;
/** 01:11.3, the records route as a whole. */
export const LOOKUP_BUDGET_MS = 9_000;
/** 01:11.4, each source 8 call from its start. */
export const CLAIMS_BUDGET_MS = 10_000;
/** 01:10.12, how long the App waits for the claims route. */
export const APP_CLAIMS_WAIT_MS = 12_000;
/** 01:11.6, the least time left in a budget that allows one retry. */
export const RETRY_MIN_REMAINING_MS = 1_500;
/** 06:8.1, the wait before the one flood map retry. */
export const FLOOD_RETRY_BACKOFF_MS = 600;
/** 06:8.1, the least time left in the 9 second budget that allows the flood map retry. */
export const FLOOD_RETRY_MIN_REMAINING_MS = 2_000;

/** 01:12.1 */
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
/** 01:12.8 */
export const CACHE_MAX_ENTRIES = 500;

/** 01:1.2 */
export const MAX_ADDRESS_CHARS = 200;
/** 01:1.3 */
export const MAX_BODY_BYTES = 2_048;
/** Rows per page for sources 4, 5 and 8. */
export const PAGE_SIZE = 1_000;
/** 01:17.8 */
export const SALT_BYTES = 16;
