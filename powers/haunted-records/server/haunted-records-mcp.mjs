// The haunted-records MCP server, bundled from packages/mcp by `npm run build:mcp`. Apache-2.0.
// Source: https://github.com/usv240/what-haunts-this-house/tree/main/packages/mcp
import { createInterface } from "node:readline";
// packages/records/src/types.ts
const QUIET_HOUSE_LINE = "No high ratings on these records.";
// packages/records/src/messages.ts
const ADDRESS_HELP = "Please type a US street address, for example 1300 Perdido St, New Orleans, LA 70112.";
const OTHERS_BELOW = "The other records are below.";
const NYLSL_OUTSIDE_NY = "This app reads a lead service line inventory only for New York State addresses.";
const NO_ZIP = "The matched address has no ZIP code, so this record was not read.";
const CLAIMS_PENDING = "The FEMA flood insurance claims for this ZIP code are still loading.";
const CONNECTICUT_DISASTERS = "FEMA's disaster list uses Connecticut's former counties, which do not match the Census planning regions, so this record was not read.";
/** 06:8.2: the flood map failed on both tries. "The other records are below." follows when another source answered. */
const FLOOD_TWICE = "The FEMA flood map did not answer, twice.";
const MESSAGES = {
	geocoder: {
		timeout: "The Census address service did not answer in time. No records were read. Please try again.",
		error: "The Census address service sent an error. No records were read. Please try again.",
		"no data": "We could not find that address in the Census address list. Check the spelling, or add the city, state and ZIP code. No records were read."
	},
	flood: {
		timeout: "The FEMA flood map did not answer in time.",
		error: "The FEMA flood map sent an error.",
		"no data": "The FEMA flood map has no flood zone for this point."
	},
	nri: {
		timeout: "The FEMA National Risk Index did not answer in time.",
		error: "The FEMA National Risk Index sent an error.",
		"no data": "The FEMA National Risk Index has no ratings for this census tract."
	},
	disasters: {
		timeout: "The FEMA disaster declarations list did not answer in time.",
		error: "The FEMA disaster declarations list sent an error.",
		"no data": "FEMA lists no federal disaster declarations for this county."
	},
	nylsl: {
		timeout: "The New York lead service line inventory did not answer in time.",
		error: "The New York lead service line inventory sent an error.",
		"no data": "The New York lead service line inventory has no record for this address or its street."
	},
	water: {
		timeout: "The EPA water system map did not answer in time.",
		error: "The EPA water system map sent an error.",
		"no data": "The EPA water system map shows no community water system at this point. The address may use a private well, or a system EPA has not mapped."
	},
	radon: {
		timeout: "The EPA radon zone map did not answer in time.",
		error: "The EPA radon zone map sent an error.",
		"no data": "The EPA radon zone map has no zone for this county."
	},
	claims: {
		timeout: "The FEMA flood insurance claims list did not answer in time.",
		error: "The FEMA flood insurance claims list sent an error.",
		"no data": "FEMA lists no flood insurance claims in this ZIP code."
	}
};
/**
* The message for one source and kind (01:13.1), with the scope word in place of "this county" (01:13.6),
* and "The other records are below." when another record source answered (01:13.5).
*/
function messageFor(source, kind, scopeWord, othersAnswered = false) {
	const base = MESSAGES[source][kind].replace("this county", scopeWord);
	return othersAnswered && kind !== "no data" ? `${base} ${OTHERS_BELOW}` : base;
}
// packages/records/src/limits.ts
/** 01:11.2 */
const GEOCODER_BUDGET_MS = 5e3;
/** 01:11.3, each of sources 2 to 7. */
const SOURCE_BUDGET_MS = 5e3;
/** 01:11.3, the records route as a whole. */
const LOOKUP_BUDGET_MS = 9e3;
/** 01:11.4, each source 8 call from its start. */
const CLAIMS_BUDGET_MS = 1e4;
/** 01:12.1 */
const CACHE_TTL_MS = 864e5;
/** Rows per page for sources 4, 5 and 8. */
const PAGE_SIZE = 1e3;
// packages/records/src/sha256.ts
const K = new Uint32Array([
	1116352408,
	1899447441,
	3049323471,
	3921009573,
	961987163,
	1508970993,
	2453635748,
	2870763221,
	3624381080,
	310598401,
	607225278,
	1426881987,
	1925078388,
	2162078206,
	2614888103,
	3248222580,
	3835390401,
	4022224774,
	264347078,
	604807628,
	770255983,
	1249150122,
	1555081692,
	1996064986,
	2554220882,
	2821834349,
	2952996808,
	3210313671,
	3336571891,
	3584528711,
	113926993,
	338241895,
	666307205,
	773529912,
	1294757372,
	1396182291,
	1695183700,
	1986661051,
	2177026350,
	2456956037,
	2730485921,
	2820302411,
	3259730800,
	3345764771,
	3516065817,
	3600352804,
	4094571909,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	1322822218,
	1537002063,
	1747873779,
	1955562222,
	2024104815,
	2227730452,
	2361852424,
	2428436474,
	2756734187,
	3204031479,
	3329325298
]);
const rotr = (x, n) => x >>> n | x << 32 - n;
/** The SHA-256 digest of `bytes`, as 64 lowercase hex characters. */
function sha256Hex(bytes) {
	const bitLength = bytes.length * 8;
	const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
	padded.set(bytes);
	padded[bytes.length] = 128;
	const view = new DataView(padded.buffer);
	view.setUint32(padded.length - 8, Math.floor(bitLength / 2 ** 32));
	view.setUint32(padded.length - 4, bitLength >>> 0);
	const h = new Uint32Array([
		1779033703,
		3144134277,
		1013904242,
		2773480762,
		1359893119,
		2600822924,
		528734635,
		1541459225
	]);
	const w = /* @__PURE__ */ new Uint32Array(64);
	for (let off = 0; off < padded.length; off += 64) {
		for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
		for (let i = 16; i < 64; i++) {
			const a = w[i - 15];
			const b = w[i - 2];
			const s0 = rotr(a, 7) ^ rotr(a, 18) ^ a >>> 3;
			const s1 = rotr(b, 17) ^ rotr(b, 19) ^ b >>> 10;
			w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
		}
		let [a, b, c, d, e, f, g, hh] = [
			h[0],
			h[1],
			h[2],
			h[3],
			h[4],
			h[5],
			h[6],
			h[7]
		];
		for (let i = 0; i < 64; i++) {
			const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
			const ch = e & f ^ ~e & g;
			const t1 = hh + S1 + ch + K[i] + w[i] >>> 0;
			const t2 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + (a & b ^ a & c ^ b & c) >>> 0;
			hh = g;
			g = f;
			f = e;
			e = d + t1 >>> 0;
			d = c;
			c = b;
			b = a;
			a = t1 + t2 >>> 0;
		}
		h[0] = h[0] + a >>> 0;
		h[1] = h[1] + b >>> 0;
		h[2] = h[2] + c >>> 0;
		h[3] = h[3] + d >>> 0;
		h[4] = h[4] + e >>> 0;
		h[5] = h[5] + f >>> 0;
		h[6] = h[6] + g >>> 0;
		h[7] = h[7] + hh >>> 0;
	}
	return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
}
/** SHA-256 of UTF-8 text. */
function sha256Text(text) {
	return sha256Hex(new TextEncoder().encode(text));
}
// packages/records/src/cache.ts
var MemoryCache = class {
	entries = /* @__PURE__ */ new Map();
	inFlight = /* @__PURE__ */ new Map();
	clock;
	maxEntries;
	ttlMs;
	constructor(clock, maxEntries = 500, ttlMs = CACHE_TTL_MS) {
		this.clock = clock;
		this.maxEntries = maxEntries;
		this.ttlMs = ttlMs;
	}
	/** Hex SHA-256 of the source and parts, joined by U+0000. Only the hash is ever stored (01:12.3). */
	static key(source, ...parts) {
		return sha256Text([source, ...parts].join("\0"));
	}
	size() {
		return this.entries.size;
	}
	capacity() {
		return this.maxEntries;
	}
	dropExpired() {
		const now = this.clock.now();
		for (const [key, entry] of this.entries) if (now - entry.fetchedAt >= this.ttlMs) this.entries.delete(key);
	}
	get(key) {
		this.dropExpired();
		const entry = this.entries.get(key);
		return entry ? {
			value: entry.value,
			fetchedAt: entry.fetchedAt
		} : void 0;
	}
	set(key, value, fetchedAt) {
		this.dropExpired();
		this.entries.delete(key);
		while (this.entries.size >= this.maxEntries) {
			const oldest = this.entries.keys().next().value;
			if (oldest === void 0) break;
			this.entries.delete(oldest);
		}
		this.entries.set(key, {
			value,
			fetchedAt
		});
	}
	/**
	* A cache hit is returned at once as `settled`. A running call younger than `budgetMs` is joined. An older one
	* is treated as dead and a new call starts. An answered result is cached when it settles (01:10.8, 01:12.4).
	*/
	getOrStart(key, start, budgetMs) {
		const hit = this.get(key);
		if (hit) return {
			settled: hit.value,
			promise: Promise.resolve(hit.value)
		};
		const now = this.clock.now();
		const running = this.inFlight.get(key);
		if (running && now - running.startedAt < budgetMs) return {
			settled: void 0,
			promise: running.promise
		};
		const entry = {
			promise: Promise.resolve(void 0),
			startedAt: now
		};
		const promise = start().then((result) => {
			if (this.inFlight.get(key) === entry) this.inFlight.delete(key);
			if (result.state === "answered") this.set(key, result, this.clock.now());
			return result;
		});
		entry.promise = promise;
		this.inFlight.set(key, entry);
		return {
			settled: void 0,
			promise
		};
	}
	/** The settled result of a running or finished call, without waiting. */
	peek(key) {
		return this.get(key)?.value;
	}
};
// packages/records/src/honesty.ts
/**
* The H4 words, in any letter case (01:15.3). "safe", "safely" and "safety" count only as whole words,
* so "unsafe" and "safeguard" do not match, while "SAFE." and "safe-keeping" do.
*/
const BANNED_WORDS = /\b(?:safe|safely|safety)\b|risk-free|no risk/i;
/** The six H1 building phrases, in any letter case, anywhere in the text (01:15.4). */
const BUILDING_PHRASES = /your house|your home|your building|this house|this home|this building/i;
const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;
const WHITE_SPACE_CONTROLS = /[\t\n\v\f\r\u0085]/g;
const CONTROLS = /\p{Cc}/gu;
const FORMAT_CHARS = /\p{Cf}/gu;
const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[\u200D\uFE0F\u20E3]|[\u{E0020}-\u{E007F}]/gu;
/**
* Cleans a recorded value before it goes into a template line (copy.md, 01:13.7).
* All Unicode dashes (U+2010 to U+2015, U+2212, U+FE58, U+FE63, U+FF0D) become "-".
* Tab, line feed, vertical tab, form feed, carriage return and next line become a space,
* so two values never run together. Every other control character, every Cf format character
* and every emoji is removed.
*/
function cleanValue(v) {
	return v.replace(DASHES, "-").replace(WHITE_SPACE_CONTROLS, " ").replace(FORMAT_CHARS, "").replace(CONTROLS, "").replace(EMOJI, "");
}
const NOT_AFTER_WORD = "(?<![\\p{L}\\p{N}_])";
const NOT_BEFORE_WORD = "(?![\\p{L}\\p{N}_])";
const MONTH_NAMES = [
	"january",
	"february",
	"march",
	"april",
	"may",
	"june",
	"july",
	"august",
	"september",
	"october",
	"november",
	"december"
];
const MONTH = `(?:${[
	...MONTH_NAMES,
	"jan",
	"feb",
	"mar",
	"apr",
	"jun",
	"jul",
	"aug",
	"sept",
	"sep",
	"oct",
	"nov",
	"dec"
].join("|")})(?!\\p{L})\\.?`;
const NUMBER_SOURCE = `(?<num>(?:${NOT_AFTER_WORD}-)?${NOT_AFTER_WORD}(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?%?)(?:st|nd|rd|th)?${NOT_BEFORE_WORD}`;
const TOKEN = new RegExp([
	`${NOT_AFTER_WORD}(?<isoY>\\d{4})-(?<isoM>\\d{2})-(?<isoD>\\d{2})(?:T[\\d:.]+(?:Z|[+-]\\d{2}:?\\d{2})?)?${NOT_BEFORE_WORD}`,
	`${NOT_AFTER_WORD}(?<ymY>\\d{4})-(?<ymM>\\d{2})(?![\\p{L}\\p{N}_]|-\\d)`,
	`${NOT_AFTER_WORD}(?<mdyM>\\d{1,2})/(?<mdyD>\\d{1,2})/(?<mdyY>\\d{4})${NOT_BEFORE_WORD}`,
	`${NOT_AFTER_WORD}(?<nameM>${MONTH})\\s+(?<nameD>\\d{1,2})(?:st|nd|rd|th)?,?\\s+(?<nameY>\\d{4})${NOT_BEFORE_WORD}`,
	`${NOT_AFTER_WORD}(?<myM>${MONTH})\\s+(?<myY>\\d{4})${NOT_BEFORE_WORD}`,
	NUMBER_SOURCE
].join("|"), "giu");
const NUMBER = new RegExp(NUMBER_SOURCE, "giu");
const pad2 = (n) => String(n).padStart(2, "0");
function monthNumber(name) {
	const key = name.toLowerCase().replace(".", "");
	return MONTH_NAMES.findIndex((m) => m.startsWith(key.slice(0, 3))) + 1;
}
/** True when year, month and day name a real calendar day, checked with a UTC round trip. */
function isCalendarDay$1(year, month, day) {
	const d = /* @__PURE__ */ new Date(0);
	d.setUTCFullYear(year, month - 1, day);
	return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}
function isoDay$1(year, month, day) {
	return isCalendarDay$1(Number(year), month, day) ? `${year}-${pad2(month)}-${pad2(day)}` : null;
}
function isoMonth(year, month) {
	return month >= 1 && month <= 12 ? `${year}-${pad2(month)}` : null;
}
/** The plain numbers in a piece of text that looked like a date but names no real day or month. */
function numbersOnly(text, out) {
	for (const m of text.matchAll(NUMBER)) {
		const num = m.groups?.["num"];
		if (num !== void 0) out.add(num.replaceAll(",", ""));
	}
}
/**
* The H5 tokens of a text (design section 13, 01:15.2). Full dates give YYYY-MM-DD, whether written
* as 2026-01-24 (any time part is dropped), 1/24/2026 or January 24, 2026 (short month names and
* ordinals too). Month and year give YYYY-MM. Numbers lose their thousands separators and keep a
* decimal part, a percent sign and a minus sign as written; a year alone is a number. A date that
* names no real day or month gives its numbers instead.
*/
function numbersAndDates(text) {
	const out = /* @__PURE__ */ new Set();
	for (const m of text.matchAll(TOKEN)) {
		const g = m.groups ?? {};
		let date;
		if (g["isoY"] !== void 0) date = isoDay$1(g["isoY"], Number(g["isoM"]), Number(g["isoD"]));
		else if (g["ymY"] !== void 0) date = isoMonth(g["ymY"], Number(g["ymM"]));
		else if (g["mdyY"] !== void 0) date = isoDay$1(g["mdyY"], Number(g["mdyM"]), Number(g["mdyD"]));
		else if (g["nameY"] !== void 0) date = isoDay$1(g["nameY"], monthNumber(g["nameM"] ?? ""), Number(g["nameD"]));
		else if (g["myY"] !== void 0) date = isoMonth(g["myY"], monthNumber(g["myM"] ?? ""));
		else if (g["num"] !== void 0) {
			out.add(g["num"].replaceAll(",", ""));
			continue;
		}
		if (date) out.add(date);
		else if (date === null) numbersOnly(m[0].replace(/^\p{L}+\.?/u, " ").replace(/T[\d:.].*$/iu, ""), out);
	}
	return out;
}
/** The H5 tokens of a record: `numbersAndDates` of every string value, and every finite number value as written by String. */
function recordTokens(record) {
	const out = /* @__PURE__ */ new Set();
	for (const v of Object.values(record)) if (typeof v === "string") for (const t of numbersAndDates(v)) out.add(t);
	else if (typeof v === "number" && Number.isFinite(v)) out.add(String(v));
	return out;
}
/** The line that replaces any template line that fails a check in `finalizeLine` (design section 13). */
const FALLBACK_LINE = "The source record is linked below.";
const COPY_FAULT = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]|\p{Cf}|\p{Cc}|\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}/u;
const LIKELY_SERVE = /likely serve/i;
const SERVES_WITHOUT_LIKELY = /(?<!likely )\bserves? this address/i;
/**
* True when a building phrase may stand in the line (H1 exceptions): only a flood zone line read at the
* point or the address, and an address-level service line. Every other source and scope, including a
* street-level service line and the water system, which is read at the point, may not use one.
*/
function buildingPhraseAllowed(source, scope) {
	if (source === "flood") return scope === "point" || scope === "address";
	if (source === "nylsl") return scope === "address";
	return false;
}
function failsWording(source, scope, line) {
	if (COPY_FAULT.test(line)) return true;
	if (BANNED_WORDS.test(line)) return true;
	if (!buildingPhraseAllowed(source, scope) && BUILDING_PHRASES.test(line)) return true;
	if (source === "water" && (!LIKELY_SERVE.test(line) || SERVES_WITHOUT_LIKELY.test(line))) return true;
	return false;
}
function failsNumbers(line, record) {
	const known = recordTokens(record);
	for (const token of numbersAndDates(line)) if (!known.has(token)) return true;
	return false;
}
/**
* The gate every template line passes through (design section 13). Step 1, cleaning the recorded values,
* happens when the template is filled. Step 2 checks the wording: copy.md, H4, H1 and, for the water
* source, H9. Step 3 checks that every number and date is in the record (H5). A line that fails is
* replaced by FALLBACK_LINE, and one "honesty-fallback" event is logged with the source and kind only,
* never the line or a record value (H8). The fallback line names no record, so it is kept as it is.
*/
function finalizeLine(source, scope, line, record, logger) {
	if (line === "The source record is linked below.") return line;
	if (failsWording(source, scope, line) || failsNumbers(line, record)) {
		logger.log({
			source,
			kind: "honesty-fallback"
		});
		return FALLBACK_LINE;
	}
	return line;
}
// packages/records/src/normalize/category.ts
/** The five categories, most serious first (01:6.7). */
const SEVERITY = Object.freeze([
	"lead",
	"galvanized requiring replacement",
	"unknown",
	"non-lead",
	"no service"
]);
/**
* Keeps the ASCII letters A to Z only, in lower case (01:7.2). Letters are picked before lower-casing,
* so no other script's case mapping can turn into a to z.
*/
function letterFold(s) {
	return s.replace(/[^A-Za-z]/g, "").toLowerCase();
}
/** The table of 01:7.3, keyed by letter-folded value. The canonical labels fold into it too (P01.4). */
const BY_FOLD = /* @__PURE__ */ new Map([
	["lead", "lead"],
	["leads", "lead"],
	["gslrr", "galvanized requiring replacement"],
	["grr", "galvanized requiring replacement"],
	["galvanizedrequiringreplacement", "galvanized requiring replacement"],
	["unknown", "unknown"],
	["unknownsl", "unknown"],
	["unknownleadstatusunknown", "unknown"],
	["nonlead", "non-lead"],
	["copper", "non-lead"],
	["plastic", "non-lead"],
	["noservice", "no service"],
	["noserv", "no service"],
	["ns", "no service"]
]);
Object.freeze(BY_FOLD);
/** Maps a recorded `sl_category` to one of the five categories (01:7.1, 01:7.3, 01:7.4). */
function normalizeCategory(raw) {
	if (typeof raw !== "string") return "unknown";
	return BY_FOLD.get(letterFold(raw)) ?? "unknown";
}
// packages/records/src/normalize/dates.ts
/** The text shown when the inventory holds "0", a blank or anything that is not a date in range. */
const NO_DATE_RECORDED = "no date recorded";
/** The earliest year shown. */
const MIN_YEAR = 1800;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MDY_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const YEAR = /^\d{4}$/;
/** True when year, month and day name a real calendar day, checked with a UTC round trip. */
function isCalendarDay(year, month, day) {
	const d = /* @__PURE__ */ new Date(0);
	d.setUTCFullYear(year, month - 1, day);
	return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}
/**
* Reads a recorded installation date. After trimming: YYYY-MM-DD is returned as written,
* M/D/YYYY as YYYY-MM-DD, and four digits as the year, each only for a real day and a year
* from 1800 to `currentYear`. Anything else gives "no date recorded".
*/
function installDate(raw, currentYear) {
	if (typeof raw !== "string") return NO_DATE_RECORDED;
	const text = raw.trim();
	const inRange = (year) => year >= MIN_YEAR && year <= currentYear;
	const iso = ISO_DATE.exec(text);
	if (iso) {
		const [year, month, day] = [
			Number(iso[1]),
			Number(iso[2]),
			Number(iso[3])
		];
		return inRange(year) && isCalendarDay(year, month, day) ? text : NO_DATE_RECORDED;
	}
	const mdy = MDY_DATE.exec(text);
	if (mdy) {
		const [month, day, year] = [
			Number(mdy[1]),
			Number(mdy[2]),
			Number(mdy[3])
		];
		if (!inRange(year) || !isCalendarDay(year, month, day)) return NO_DATE_RECORDED;
		return `${mdy[3]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
	}
	if (YEAR.test(text)) return inRange(Number(text)) ? text : NO_DATE_RECORDED;
	return NO_DATE_RECORDED;
}
// packages/records/src/soql.ts
/**
* Wraps `s` in single quotes, with every single quote in `s` doubled.
* Percent signs and underscores are kept as written: they are wildcards only in a LIKE pattern,
* and design section 6 cuts the street core in the inventory pattern to A to Z, 0 to 9 and space.
*/
function quoteLiteral(s) {
	return `'${s.replaceAll("'", "''")}'`;
}
// packages/records/src/budget.ts
const TIMED_OUT = Symbol("timeout");
/**
* Runs `attempt` until `min(now + perCallMs, deadline)`. A slow attempt is aborted and gives "timeout".
* A retryable failure with at least RETRY_MIN_REMAINING_MS left gets one more attempt against the same end.
* There is never a third attempt (01:11.6).
*/
async function callWithBudget(clock, budget, attempt, isRetryable) {
	const end = Math.min(clock.now() + budget.perCallMs, budget.deadline);
	for (let round = 0; round < 2; round++) {
		const left = end - clock.now();
		if (left <= 0) return {
			ok: false,
			kind: "timeout"
		};
		const controller = new AbortController();
		const timer = new AbortController();
		const sleeping = clock.sleep(left, timer.signal).then(() => TIMED_OUT, () => void 0);
		let outcome;
		try {
			outcome = await Promise.race([attempt(controller.signal).then((value) => ({ value }), (error) => ({ error })), sleeping]);
		} finally {
			timer.abort();
		}
		if (outcome === TIMED_OUT || outcome === void 0) {
			controller.abort();
			return {
				ok: false,
				kind: "timeout"
			};
		}
		if ("value" in outcome) return {
			ok: true,
			value: outcome.value
		};
		if (!(round === 0 && isRetryable(outcome.error) && end - clock.now() >= 1500)) return {
			ok: false,
			kind: "error"
		};
	}
	return {
		ok: false,
		kind: "error"
	};
}
// packages/records/src/deps.ts
/**
* A transport failure or an unparseable body. Its message is fixed and never holds the URL,
* because the URL holds the point, ZIP5 or the address (01:16.3).
*/
var NetworkError = class extends Error {
	constructor() {
		super("network error");
		this.name = "NetworkError";
	}
};
/** The error a sleep or a call rejects with when its signal aborts. */
function abortError() {
	const e = /* @__PURE__ */ new Error("The operation was aborted.");
	e.name = "AbortError";
	return e;
}
// packages/records/src/sources/common.ts
var HttpStatusError = class extends Error {
	status;
	constructor(status) {
		super(`http ${status}`);
		this.name = "HttpStatusError";
		this.status = status;
	}
};
/** A body that does not have the shape a source promises. Its message never holds a value. */
var ParseError = class extends Error {
	constructor() {
		super("unexpected body");
		this.name = "ParseError";
	}
};
/** An ArcGIS body with an `error` member, which the layers send with HTTP 200 (01:3.3). */
var ArcgisErrorBody = class extends ParseError {
	constructor() {
		super();
		this.name = "ArcgisErrorBody";
	}
};
const isRetryable = (e) => e instanceof NetworkError || e instanceof HttpStatusError && e.status >= 500;
/** GET `url` inside the budget, check the status, and parse the body. */
async function getParsed(deps, url, budget, parse) {
	let status;
	const r = await callWithBudget(deps.clock, budget, async (signal) => {
		const res = await deps.http.get(url, { signal });
		status = res.status;
		if (res.status < 200 || res.status > 299) throw new HttpStatusError(res.status);
		return parse(res.json);
	}, isRetryable);
	if (r.ok) return {
		ok: true,
		value: r.value,
		status: status ?? 200
	};
	return status === void 0 ? {
		ok: false,
		kind: r.kind
	} : {
		ok: false,
		kind: r.kind,
		status
	};
}
/** One attempt with no retry inside it. `error` is what the attempt threw, so the caller can decide on a retry. */
async function getOnce(deps, url, budget, parse) {
	let status;
	let error;
	const r = await callWithBudget(deps.clock, budget, async (signal) => {
		try {
			const res = await deps.http.get(url, { signal });
			status = res.status;
			if (res.status < 200 || res.status > 299) throw new HttpStatusError(res.status);
			return parse(res.json);
		} catch (e) {
			error = e;
			throw e;
		}
	}, () => false);
	if (r.ok) return {
		ok: true,
		value: r.value,
		status: status ?? 200
	};
	return status === void 0 ? {
		ok: false,
		kind: r.kind,
		error
	} : {
		ok: false,
		kind: r.kind,
		status,
		error
	};
}
/**
* The flood map's one retry (06:8.1). A network error, a timeout, an HTTP 5xx or an ArcGIS error body is asked again
* once, after FLOOD_RETRY_BACKOFF_MS, and only when FLOOD_RETRY_MIN_REMAINING_MS of the budget are left. The retry has
* its own per-call window, cut by the same deadline. There is never a third call (01:11.6).
*/
async function getWithBackoff(deps, url, budget, parse) {
	const first = await getOnce(deps, url, budget, parse);
	const strip = (g) => {
		if (g.ok) return g;
		return g.status === void 0 ? {
			ok: false,
			kind: g.kind
		} : {
			ok: false,
			kind: g.kind,
			status: g.status
		};
	};
	if (first.ok) return {
		...strip(first),
		tries: 1
	};
	const e = first.error;
	if (!(first.kind === "timeout" || e instanceof ArcgisErrorBody || isRetryable(e)) || budget.deadline - deps.clock.now() < 2e3) return {
		...strip(first),
		tries: 1
	};
	await deps.clock.sleep(600);
	return {
		...strip(await getOnce(deps, url, budget, parse)),
		tries: 2
	};
}
function isObject(v) {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}
/** The attributes of each feature in an ArcGIS query body. A body with `error` fails, whatever the status (01:3.3). */
function arcgisFeatures(json) {
	if (isObject(json) && "error" in json) throw new ArcgisErrorBody();
	if (!isObject(json) || !Array.isArray(json.features)) throw new ParseError();
	return json.features.map((f) => {
		if (!isObject(f) || !isObject(f.attributes)) throw new ParseError();
		return f.attributes;
	});
}
function str(v) {
	if (typeof v === "string") return v;
	if (typeof v === "number" && Number.isFinite(v)) return String(v);
	return null;
}
/** Builds a URL from a base and parameters, encoded with encodeURIComponent. */
function withParams(base, params) {
	return `${base}?${Object.entries(params).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&")}`;
}
/** The point-query parameters shared by the ArcGIS sources. */
function pointParams(x, y, outFields, format = "json") {
	return {
		geometry: `${x},${y}`,
		geometryType: "esriGeometryPoint",
		inSR: "4326",
		spatialRel: "esriSpatialRelIntersects",
		outFields,
		returnGeometry: "false",
		f: format
	};
}
// packages/records/src/sources/arcgis.ts
const FLOOD_BASE = "https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query";
const FLOOD_FIELDS = "FLD_ZONE,ZONE_SUBTY,SFHA_TF,DFIRM_ID";
function floodUrl(x, y, format = "json") {
	return withParams(FLOOD_BASE, pointParams(x, y, FLOOD_FIELDS, format));
}
function parseFlood(json) {
	return arcgisFeatures(json).map((a) => ({
		FLD_ZONE: str(a.FLD_ZONE),
		ZONE_SUBTY: str(a.ZONE_SUBTY),
		SFHA_TF: str(a.SFHA_TF),
		DFIRM_ID: str(a.DFIRM_ID)
	}));
}
const NRI_BASE = "https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0/query";
const HAZARDS = [
	["AVLN", "Avalanche"],
	["CFLD", "Coastal Flooding"],
	["CWAV", "Cold Wave"],
	["DRGT", "Drought"],
	["ERQK", "Earthquake"],
	["HAIL", "Hail"],
	["HWAV", "Heat Wave"],
	["HRCN", "Hurricane"],
	["ISTM", "Ice Storm"],
	["LNDS", "Landslide"],
	["LTNG", "Lightning"],
	["IFLD", "Inland Flooding"],
	["SWND", "Strong Wind"],
	["TRND", "Tornado"],
	["TSUN", "Tsunami"],
	["VLCN", "Volcanic Activity"],
	["WFIR", "Wildfire"],
	["WNTW", "Winter Weather"]
];
const NRI_FIELDS = [
	"NRI_VER",
	"RISK_RATNG",
	...HAZARDS.map(([c]) => `${c}_RISKR`)
].join(",");
function nriUrl(tract, format = "json") {
	return withParams(NRI_BASE, {
		where: `TRACTFIPS=${quoteLiteral(tract)}`,
		outFields: NRI_FIELDS,
		returnGeometry: "false",
		f: format
	});
}
function parseNri(json) {
	const a = arcgisFeatures(json)[0];
	if (a === void 0) return null;
	const ratings = {};
	for (const [code] of HAZARDS) ratings[code] = str(a[`${code}_RISKR`]);
	return {
		NRI_VER: str(a.NRI_VER),
		RISK_RATNG: str(a.RISK_RATNG),
		ratings
	};
}
const WATER_BASE = "https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query";
const WATER_FIELDS = "PWSID,PWS_Name,Symbology_Field,Data_Provider_Type,Population_Served_Count,Detailed_Facility_Report";
function waterUrl(x, y, format = "json") {
	return withParams(WATER_BASE, pointParams(x, y, WATER_FIELDS, format));
}
function parseWater(json) {
	return arcgisFeatures(json).map((a) => ({
		PWSID: str(a.PWSID),
		PWS_Name: str(a.PWS_Name),
		Symbology_Field: str(a.Symbology_Field),
		Data_Provider_Type: str(a.Data_Provider_Type),
		Population_Served_Count: typeof a.Population_Served_Count === "number" && Number.isFinite(a.Population_Served_Count) ? a.Population_Served_Count : null,
		Detailed_Facility_Report: str(a.Detailed_Facility_Report)
	}));
}
const RADON_BASE = "https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer/0/query";
const RADON_FIELDS = "CountyFIPS,CountyName,StateName,RadonZone";
function radonUrl(x, y, format = "json") {
	return withParams(RADON_BASE, pointParams(x, y, RADON_FIELDS, format));
}
function parseRadon(json) {
	const a = arcgisFeatures(json)[0];
	if (a === void 0) return null;
	return {
		CountyFIPS: str(a.CountyFIPS),
		CountyName: str(a.CountyName),
		StateName: str(a.StateName),
		RadonZone: a.RadonZone
	};
}
// packages/records/src/classify.ts
const RADON_ADVICE = "EPA advises testing every home for radon.";
const HIGH_RATINGS = /* @__PURE__ */ new Set(["Very High", "Relatively High"]);
/** Thousands separators for counts above 999 (design section 12.2). */
function formatCount(n) {
	return n.toLocaleString("en-US");
}
const v = (s, missing = "not recorded") => {
	const c = cleanValue(s ?? "").trim();
	return c === "" ? missing : c;
};
function item(ctx, source, scope, id, line, record) {
	const base = {
		id,
		source,
		scope,
		line: finalizeLine(source, scope, line, record, ctx.logger),
		record,
		link: ctx.link,
		fetchedAt: ctx.fetchedAt
	};
	return ctx.version === void 0 ? base : {
		...base,
		version: ctx.version
	};
}
function classifyFlood(features, ctx) {
	if (features.length === 0) return {
		finding: null,
		quiet: {
			...item(ctx, "flood", "point", "flood-zone", MESSAGES.flood["no data"], { features: 0 }),
			kind: "flood-zone"
		},
		floodInsuranceStatement: false
	};
	const pairs = [...new Set(features.map((f) => `${v(f.FLD_ZONE)} / ${v(f.ZONE_SUBTY, "none")}`))];
	const sfha = features.find((f) => f.SFHA_TF === "T");
	const shown = sfha ?? features[0];
	const zone = v(shown.FLD_ZONE);
	const subtype = cleanValue(shown.ZONE_SUBTY ?? "").trim();
	const record = {
		FLD_ZONE: shown.FLD_ZONE,
		ZONE_SUBTY: shown.ZONE_SUBTY,
		SFHA_TF: shown.SFHA_TF,
		DFIRM_ID: shown.DFIRM_ID,
		zones: pairs.join("; ")
	};
	const tail = subtype === "" ? "" : ` Zone subtype: ${subtype}.`;
	if (sfha) return {
		finding: {
			...item(ctx, "flood", "point", "flood-zone", `The FEMA flood map puts this address in flood zone ${zone}, a special flood hazard area.${tail}`, record),
			kind: "flood-zone"
		},
		quiet: null,
		floodInsuranceStatement: true
	};
	return {
		finding: null,
		quiet: {
			...item(ctx, "flood", "point", "flood-zone", `The FEMA flood map puts this address in flood zone ${zone}, outside the special flood hazard area.${tail}`, record),
			kind: "flood-zone"
		},
		floodInsuranceStatement: false
	};
}
function classifyHazards(nri, ctx) {
	const findings = [];
	const quiet = [];
	const ver = v(nri.NRI_VER);
	for (const [code, name] of HAZARDS) {
		const raw = nri.ratings[code];
		const rating = v(raw, "not recorded");
		const record = {
			hazard: code,
			name,
			rating: raw,
			NRI_VER: nri.NRI_VER,
			RISK_RATNG: nri.RISK_RATNG
		};
		if (raw !== null && HIGH_RATINGS.has(raw)) {
			const line = `The FEMA National Risk Index (${ver}) rates this census tract ${raw} for ${name.toLowerCase()}.`;
			findings.push({
				...item(ctx, "nri", "tract", `hazard:${code}`, line, record),
				kind: "hazard",
				hazard: code
			});
		} else {
			const line = `The FEMA National Risk Index (${ver}) lists ${name.toLowerCase()} for this census tract as: ${rating}.`;
			quiet.push({
				...item(ctx, "nri", "tract", `hazard:${code}`, line, record),
				kind: "hazard",
				hazard: code
			});
		}
	}
	const rank = (f) => f.record.rating === "Very High" ? 0 : 1;
	findings.sort((a, b) => rank(a) - rank(b));
	return {
		findings,
		quiet
	};
}
const isoDay = (s) => s !== null && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
function distinctDeclarations(rows) {
	const byNumber = /* @__PURE__ */ new Map();
	for (const r of rows) {
		const d = {
			disasterNumber: r.disasterNumber,
			incidentType: v(r.incidentType),
			title: v(r.declarationTitle),
			date: isoDay(r.declarationDate)
		};
		const seen = byNumber.get(r.disasterNumber);
		if (!seen || d.date !== "" && (seen.date === "" || d.date < seen.date)) byNumber.set(r.disasterNumber, d);
	}
	return [...byNumber.values()].sort((a, b) => a.date === b.date ? b.disasterNumber - a.disasterNumber : a.date < b.date ? 1 : -1);
}
function classifyDisasters(paged, scopeWord, ctx) {
	const list = distinctDeclarations(paged.rows);
	if (list.length === 0) return {
		quiet: {
			...item(ctx, "disasters", "county", "disaster-history", MESSAGES.disasters["no data"].replace("this county", scopeWord), { count: 0 }),
			kind: "disaster-history"
		},
		fact: null
	};
	const partial = !paged.complete;
	const n = list.length;
	const latest = list[0];
	const countText = `${partial ? "at least " : ""}${formatCount(n)}`;
	const noun = n === 1 && !partial ? "federal disaster declaration" : "federal disaster declarations";
	const byType = /* @__PURE__ */ new Map();
	for (const d of list) byType.set(d.incidentType, (byType.get(d.incidentType) ?? 0) + 1);
	const types = [...byType.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
	const record = {
		count: n,
		latestDate: latest.date,
		latestTitle: latest.title,
		latestNumber: latest.disasterNumber,
		partial
	};
	for (const [t, c] of types) record[`type: ${t}`] = c;
	const quietLine = `FEMA lists ${countText} ${noun} for ${scopeWord}.${latest.date === "" ? ` The most recent was: ${latest.title}.` : ` The most recent was declared on ${latest.date}: ${latest.title}.`}`;
	const factLine = `FEMA lists ${countText} ${noun} for ${scopeWord}: ${types.map(([t, c]) => `${formatCount(c)} ${t}`).join(", ")}.`;
	const quiet = {
		...item(ctx, "disasters", "county", "disaster-history", quietLine, record),
		kind: "disaster-history"
	};
	const fact = {
		...item(ctx, "disasters", "county", "disaster-history-fact", factLine, record),
		kind: "disaster-history",
		declarations: list
	};
	if (partial) {
		quiet.partial = true;
		fact.partial = true;
	}
	return {
		quiet,
		fact
	};
}
const RECORDED_WORD = /* @__PURE__ */ new Set(["copper", "plastic"]);
function classifyServiceLine(rows, ctx) {
	const address = rows.filter((r) => r.match === "address");
	const used = address.length > 0 ? address : rows.filter((r) => r.match === "street");
	if (used.length === 0) return {
		finding: null,
		quiet: {
			...item(ctx, "nylsl", "address", "service-line", MESSAGES.nylsl["no data"], { rows: 0 }),
			kind: "service-line"
		},
		locality: null
	};
	const street = address.length === 0;
	const scope = street ? "street" : "address";
	const cats = used.map((r) => normalizeCategory(r.row.sl_category));
	const category = SEVERITY.find((c) => cats.includes(c));
	const chosen = used[cats.indexOf(category)].row;
	const publicDate = installDate(chosen.public_sl_installation_or, ctx.currentYear);
	const customerDate = installDate(chosen.customer_sl_installation, ctx.currentYear);
	const record = {
		...chosen,
		category,
		match: street ? "street-level" : "address-level",
		rows: used.length,
		publicInstalled: publicDate,
		customerInstalled: customerDate
	};
	const c2 = {
		...ctx,
		link: ctx.linkFor(chosen.street_address ?? "")
	};
	let line;
	if (street) {
		const head = "The New York inventory has a record for a service line on this street, with no house number.";
		const tail = "It may not be the line for this address.";
		line = category === "unknown" ? `${head} The water system has not yet identified that line's material. ${tail}` : `${head} It lists that line as ${category}. ${tail}`;
	} else if (category === "unknown") line = "The water system has not yet identified the material of the service line at this address.";
	else if (category === "lead" || category === "galvanized requiring replacement") line = `The New York inventory lists the service line at this address as ${category}. Customer side: ${v(chosen.customer_sl_material)}. Public side: ${v(chosen.current_public_side_sl)}. Public side installed: ${publicDate}. Customer side installed: ${customerDate}.`;
	else if (category === "non-lead") {
		const word = cleanValue(chosen.sl_category ?? "").trim();
		line = RECORDED_WORD.has(word.toLowerCase()) ? `The New York inventory lists the service line at this address as non-lead, recorded as ${word}.` : "The New York inventory lists the service line at this address as non-lead.";
	} else line = "The New York inventory lists no service line at this address.";
	if (!street && used.length > 1) line += ` The inventory has ${formatCount(used.length)} records for it.`;
	const base = item(c2, "nylsl", scope, "service-line", line, record);
	const locality = chosen.locality;
	if (category === "lead" || category === "galvanized requiring replacement" || category === "unknown") return {
		finding: {
			...base,
			kind: "service-line"
		},
		quiet: null,
		locality
	};
	return {
		finding: null,
		quiet: {
			...base,
			kind: "service-line"
		},
		locality
	};
}
function toWaterSystem(f) {
	const report = f.Detailed_Facility_Report;
	return {
		pwsid: v(f.PWSID),
		name: v(f.PWS_Name),
		symbology: v(f.Symbology_Field),
		providerType: f.Data_Provider_Type === "" ? null : f.Data_Provider_Type,
		populationServed: f.Population_Served_Count,
		facilityReport: report !== null && report.startsWith("https://") ? report : null
	};
}
function classifyWater(features, ctx) {
	if (features.length === 0) return null;
	const systems = features.map(toWaterSystem);
	const record = { systems: systems.length };
	systems.forEach((s, i) => {
		record[`PWS_Name ${i + 1}`] = s.name;
		record[`PWSID ${i + 1}`] = s.pwsid;
		record[`Symbology_Field ${i + 1}`] = s.symbology;
		record[`Population_Served_Count ${i + 1}`] = s.populationServed;
	});
	let line;
	if (systems.length === 1) {
		const s = systems[0];
		line = `${s.name} (${s.pwsid}) is the water system that likely serves this address, by EPA's service area map.`;
		if (s.symbology === "Modeled") line += " EPA modeled this boundary.";
	} else line = `These are the water systems that likely serve this address, by EPA's service area map: ${systems.map((s) => `${s.name} (${s.pwsid})`).join(", ")}.`;
	return {
		...item(ctx, "water", "point", "water-system", line, record),
		kind: "water-system",
		systems
	};
}
function waterUnknown(locality, ctx) {
	const place = v(locality);
	return {
		...item(ctx, "nylsl", "street", "water-system-unknown", `The inventory does not name the water system. It lists the locality as ${place}.`, { locality }),
		kind: "water-system-unknown",
		locality: place
	};
}
function classifyRadon(feature, scopeWord, ctx) {
	const zone = feature?.RadonZone;
	const record = {
		RadonZone: typeof zone === "number" || typeof zone === "string" ? zone : null,
		CountyName: feature?.CountyName ?? null,
		StateName: feature?.StateName ?? null,
		CountyFIPS: feature?.CountyFIPS ?? null
	};
	const z = typeof zone === "number" ? zone : typeof zone === "string" && /^\d$/.test(zone.trim()) ? Number(zone) : NaN;
	if (z === 1) return {
		finding: {
			...item(ctx, "radon", "county", "radon", `EPA's radon map predicts zone 1 for ${scopeWord}, the zone with the highest predicted indoor radon levels. ${RADON_ADVICE}`, record),
			kind: "radon"
		},
		quiet: null
	};
	if (z === 2 || z === 3) return {
		finding: null,
		quiet: {
			...item(ctx, "radon", "county", "radon", `EPA's radon map predicts zone ${z} for ${scopeWord}. ${RADON_ADVICE}`, record),
			kind: "radon"
		}
	};
	return {
		finding: null,
		quiet: {
			...item(ctx, "radon", "county", "radon", `${MESSAGES.radon["no data"].replace("this county", scopeWord)} ${RADON_ADVICE}`, record),
			kind: "radon"
		}
	};
}
function yearCounts(years) {
	const m = /* @__PURE__ */ new Map();
	for (const y of years) m.set(y, (m.get(y) ?? 0) + 1);
	return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([year, count]) => ({
		year,
		count
	}));
}
function classifyClaims(paged, ctx) {
	const count = paged.count;
	if (count === 0) return {
		fact: null,
		noDataLine: MESSAGES.claims["no data"]
	};
	const complete = paged.complete && paged.rows.length >= count;
	const years = complete ? yearCounts(paged.rows) : null;
	const record = {
		count,
		rowsRead: paged.rows.length,
		complete
	};
	let line;
	const noun = count === 1 ? "flood insurance claim" : "flood insurance claims";
	if (years && years.length > 0) {
		const first = years[0].year;
		const last = years[years.length - 1].year;
		record.yearCount = years.length;
		record.firstYear = first;
		record.lastYear = last;
		for (const y of years) record[`year ${y.year}`] = y.count;
		line = years.length === 1 ? `FEMA lists ${formatCount(count)} ${noun} in this ZIP code, in ${first}.` : `FEMA lists ${formatCount(count)} ${noun} in this ZIP code, in ${years.length} years from ${first} to ${last}.`;
	} else line = `FEMA lists ${formatCount(count)} ${noun} in this ZIP code. The years of loss could not all be read in time.`;
	const fact = {
		...item(ctx, "claims", "zip", "nfip-claims", line, record),
		kind: "nfip-claims",
		count,
		years
	};
	if (!complete) fact.partial = true;
	return { fact };
}
// packages/records/src/http.ts
const USER_AGENT = "what-haunts-this-house/0.1 (+https://github.com/usv240/what-haunts-this-house)";
const realClock = {
	now: () => Date.now(),
	sleep(ms, signal) {
		if (signal?.aborted) return Promise.reject(abortError());
		if (ms <= 0) return Promise.resolve();
		return new Promise((resolve, reject) => {
			const t = setTimeout(resolve, ms);
			signal?.addEventListener("abort", () => {
				clearTimeout(t);
				reject(abortError());
			}, { once: true });
		});
	}
};
/**
* GET with `fetch`. The server version sends the descriptive User-Agent (01:11.7). The browser version passes
* `userAgent: null`, because a browser cannot set it, and sends no credentials and no referrer (01:18.3).
* An error never holds the URL (01:16.3).
*/
function fetchHttpClient(options = { userAgent: USER_AGENT }) {
	return { async get(url, init) {
		const f = options.fetchImpl ?? globalThis.fetch;
		let res;
		try {
			res = await f(url, {
				method: "GET",
				signal: init.signal,
				credentials: "omit",
				referrerPolicy: "no-referrer",
				headers: options.userAgent === null ? { Accept: "application/json" } : {
					Accept: "application/json",
					"User-Agent": options.userAgent
				}
			});
		} catch (e) {
			if (init.signal.aborted) throw abortError();
			throw new NetworkError();
		}
		let json;
		try {
			json = await res.json();
		} catch {
			if (init.signal.aborted) throw abortError();
			throw new NetworkError();
		}
		return {
			status: res.status,
			json
		};
	} };
}
const silentLogger = { log() {} };
// packages/records/src/normalize/address.ts
/** Long spellings of street suffixes and directions, mapped to their short USPS forms. */
const SHORT_FORMS = /* @__PURE__ */ new Map([
	["ALLEY", "ALY"],
	["AVENUE", "AVE"],
	["AV", "AVE"],
	["AVEN", "AVE"],
	["AVN", "AVE"],
	["BOULEVARD", "BLVD"],
	["BOUL", "BLVD"],
	["CIRCLE", "CIR"],
	["COURT", "CT"],
	["CRESCENT", "CRES"],
	["DRIVE", "DR"],
	["DRV", "DR"],
	["EXPRESSWAY", "EXPY"],
	["HEIGHTS", "HTS"],
	["HIGHWAY", "HWY"],
	["LANE", "LN"],
	["PARKWAY", "PKWY"],
	["PKY", "PKWY"],
	["PLACE", "PL"],
	["PLAZA", "PLZ"],
	["ROAD", "RD"],
	["SQUARE", "SQ"],
	["STREET", "ST"],
	["STR", "ST"],
	["TERRACE", "TER"],
	["TERR", "TER"],
	["TRAIL", "TRL"],
	["NORTH", "N"],
	["SOUTH", "S"],
	["EAST", "E"],
	["WEST", "W"],
	["NORTHEAST", "NE"],
	["NORTHWEST", "NW"],
	["SOUTHEAST", "SE"],
	["SOUTHWEST", "SW"]
]);
Object.freeze(SHORT_FORMS);
/** A house number: digits, optionally with one letter ("12B") or a "-digits" part ("37-10"). */
const HOUSE_NUMBER = /^\d+(?:[A-Z]|-\d+)?$/;
/**
* The glossary's "Address normalization": upper case, cut at the first ";", remove periods,
* collapse spaces, and write suffixes and directions in their short USPS forms.
*/
function normalizeForMatch(s) {
	return (s.toUpperCase().split(";", 1)[0] ?? "").replace(/\./g, "").split(/\s+/).filter((t) => t !== "").map((t) => SHORT_FORMS.get(t) ?? t).join(" ");
}
/** Splits a house part into its house number, or null when it has none, and its street, both normalized. */
function splitHousePart(s) {
	const tokens = normalizeForMatch(s).split(" ").filter((t) => t !== "");
	const first = tokens[0];
	if (first !== void 0 && tokens.length > 1 && HOUSE_NUMBER.test(first)) return {
		number: first,
		street: tokens.slice(1).join(" ")
	};
	return {
		number: null,
		street: tokens.join(" ")
	};
}
/**
* How an inventory row's street_address matches the house part (01:6.4, H3):
* "address" when both have the same house number and street, "street" when the row has no house number
* and the same street, and "none" otherwise.
*/
function matchKind(row, housePart) {
	const r = splitHousePart(row);
	const h = splitHousePart(housePart);
	if (r.street === "" || r.street !== h.street) return "none";
	if (r.number === null) return "street";
	if (h.number !== null && r.number === h.number) return "address";
	return "none";
}
/** ZIP5 from the matched address: its last comma-separated part when that is exactly five digits, else null (01:2.6). */
function zip5Of(matchedAddress) {
	const parts = matchedAddress.split(",");
	const last = (parts[parts.length - 1] ?? "").trim();
	return /^\d{5}$/.test(last) ? last : null;
}
const NEARBY_WITHIN = "within 250 meters of this address";
const NEARBY_FEW_LINE = "Fewer than 10 service lines are listed within 250 meters of this address.";
const NO_CLASS = "no class recorded";
const one = (field) => [{
	field,
	side: null
}];
const two = (system, customer) => [{
	field: system,
	side: "System side"
}, {
	field: customer,
	side: "Customer side"
}];
/** The covered list, keyed by PWSID, in the order of design section 2. Every value is from verified.md Part 7. */
const COVERED_SYSTEMS = [
	{
		pwsid: "PA1510001",
		name: "Philadelphia Water Department",
		layer: "https://services2.arcgis.com/POWz8dBwmjnei8fu/arcgis/rest/services/PWD_PFI/FeatureServer/0",
		fields: one("SLClass"),
		oidField: "OBJECTID",
		lookupPage: "https://water.phila.gov/service-line/",
		updated: "layer last edited Nov 28, 2026",
		populationServed: 16e5
	},
	{
		pwsid: "TX0150018",
		name: "San Antonio Water System",
		layer: "https://utility.arcgis.com/usrsvcs/servers/ab122966be944210a6a06f8161ffb49c/rest/services/ServiceLine/ServiceLineInventory/FeatureServer/0",
		fields: two("sys_mat", "cus_mat"),
		oidField: "OBJECTID",
		lookupPage: "https://experience.arcgis.com/experience/1204c39bf0234d54ad74e4a2ae4c4269/",
		updated: "updated June 2026, by the system's own update table",
		populationServed: 1999472
	},
	{
		pwsid: "TX0570004",
		name: "Dallas Water Utilities",
		layer: "https://services2.arcgis.com/rwnOSbfKSwyTBcwN/arcgis/rest/services/ServiceLine_viewing_270d198a2a4f44cdbc63b617e6c52ff2/FeatureServer/0",
		fields: one("bothsidesstatus"),
		oidField: "OBJECTID",
		lookupPage: "https://dallascityhall.com/departments/waterutilities/Pages/Lead-and-Copper-.aspx",
		updated: "layer last edited Dec 2, 2026",
		populationServed: 1356479
	},
	{
		pwsid: "CO0116001",
		name: "Denver Water",
		layer: "https://services.arcgis.com/czCXlxn6hYtK4vdg/arcgis/rest/services/LRP_Inventory_LCRR_DEMO/FeatureServer/0",
		fields: one("lsli_final_lead_cat"),
		oidField: "OBJECTID",
		lookupPage: "https://experience.arcgis.com/experience/26531bf694514f75806ab04f2d236647",
		updated: "layer last edited Nov 10, 2026",
		populationServed: 1287e3
	},
	{
		pwsid: "MI0001800",
		name: "Detroit Water and Sewerage Department",
		layer: "https://utility.arcgis.com/usrsvcs/servers/785ae3fe403c46e48434c9f3108f9c10/rest/services/Service_Lines_Public/FeatureServer/0",
		fields: one("FEDERALCLASSIFICATION"),
		oidField: "OBJECTID",
		lookupPage: "https://experience.arcgis.com/experience/bad3aa3323f94e4daa11f2a7f9ebfe4c",
		updated: "service item modified Mar 11, 2026",
		populationServed: 633218
	},
	{
		pwsid: "DC0000002",
		name: "DC Water",
		layer: "https://geo.dcwater.com/arcgis/rest/services/Public/WaterServiceInfo_LPRAP/MapServer/1",
		fields: one("Display_Category"),
		oidField: "OBJECTID",
		lookupPage: "https://www.dcwater.com/resources/open-data-portal/service-line-materials-dashboard",
		updated: "web map item modified Oct 2, 2026",
		populationServed: 632323
	},
	{
		pwsid: "PA5020038",
		name: "Pittsburgh Water",
		layer: "https://services5.arcgis.com/jAsbh6V9IpseXByp/arcgis/rest/services/PGH2O_Water_Service_Line_Material/FeatureServer/0",
		fields: two("FinalReportedMaterialPublic", "FinalReportedMaterialPrivate"),
		oidField: "OBJECTID",
		lookupPage: "https://www.pgh2o.com/your-water/community-lead-response",
		updated: "layer last edited Oct 29, 2026",
		populationServed: 52e4
	}
];
COVERED_SYSTEMS.reduce((n, s) => n + s.populationServed, 0);
function coveredSystem(pwsid) {
	return pwsid === null ? void 0 : COVERED_SYSTEMS.find((s) => s.pwsid === pwsid);
}
function systemInfo(s) {
	return {
		pwsid: s.pwsid,
		name: s.name,
		layer: s.layer,
		lookupPage: s.lookupPage,
		updated: s.updated
	};
}
/** The statistics call of verified.md Part 7: a count of the OID field grouped by one class field, at 250 meters. */
function nearbyUrl(s, field, x, y) {
	return withParams(`${s.layer}/query`, {
		where: "1=1",
		geometry: `${x},${y}`,
		geometryType: "esriGeometryPoint",
		inSR: "4326",
		distance: String(250),
		units: "esriSRUnit_Meter",
		spatialRel: "esriSpatialRelIntersects",
		outStatistics: JSON.stringify([{
			statisticType: "count",
			onStatisticField: s.oidField,
			outStatisticFieldName: "n"
		}]),
		groupByFieldsForStatistics: field,
		returnGeometry: "false",
		f: "json"
	});
}
/**
* The classes of one statistics reply. A body with `error`, a feature without attributes or a count that is not
* a whole number fails. Labels lose control, format and emoji characters (copy.md); a blank label is NO_CLASS,
* and classes that clean to the same label are added together.
*/
function parseNearby(json, field) {
	if (!isObject(json) || "error" in json || !Array.isArray(json.features)) throw new ParseError();
	const out = /* @__PURE__ */ new Map();
	for (const f of json.features) {
		if (!isObject(f) || !isObject(f.attributes)) throw new ParseError();
		const n = f.attributes.n;
		if (typeof n !== "number" || !Number.isInteger(n) || n < 0) throw new ParseError();
		const raw = f.attributes[field];
		const label = typeof raw === "string" || typeof raw === "number" ? cleanValue(String(raw)).replace(/\s+/g, " ").trim() : "";
		const key = label === "" ? NO_CLASS : label;
		out.set(key, (out.get(key) ?? 0) + n);
	}
	return [...out.entries()].map(([label, count]) => ({
		label,
		count
	}));
}
/** Answered, or few when every side lists under 10 lines. A few result keeps no class count. */
function buildNearby(s, sides, fetchedAt) {
	const system = "fields" in s ? systemInfo(s) : s;
	const total = Math.max(0, ...sides.map((x) => x.total));
	if (total < 10) return {
		kind: "few",
		system,
		total,
		fetchedAt,
		link: system.layer
	};
	return {
		kind: "answered",
		system,
		sides,
		total,
		fetchedAt,
		link: system.layer
	};
}
/** The plain failure message for a covered system's layer (06:2.7, copy.md). */
function nearbyMessage(name, kind) {
	return `The ${name} service line map ${kind === "timeout" ? "did not answer in time." : "sent an error."} ${OTHERS_BELOW}`;
}
/** The checked list's label for source 9. */
function nearbyLabel(name) {
	return `${name} service line inventory, counts within 250 meters`;
}
const noun = (n) => n === 1 ? "service line" : "service lines";
/** The first line of an answered result (H10). */
function nearbyHeadLine(r) {
	const tail = r.sides.some((s) => s.side !== null) ? ", each with a class for the system side and one for the customer side" : ", by the class the system gives each line";
	return `The ${r.system.name} service line inventory lists ${formatCount(r.total)} ${noun(r.total)} ${NEARBY_WITHIN}${tail}.`;
}
/** The checked row's line. */
function nearbyCheckedLine(r) {
	if (r.kind === "answered") return nearbyHeadLine(r);
	if (r.kind === "few") return NEARBY_FEW_LINE;
	if (r.kind === "failed" || r.kind === "timed-out") return r.message;
	return "";
}
// packages/records/src/templates.ts
const SCOPE_BY_LAST_WORD = {
	county: "this county",
	parish: "this parish",
	borough: "this borough",
	city: "this city"
};
/**
* The scope word for a Census county name, from its last word (01:2.8, H1).
* The last whitespace-separated word, lowercased, picks "this county", "this parish", "this borough" or "this city".
* Any other last word, an empty or blank name, or a missing name gives "this area".
*/
function scopeWordFor(countyName) {
	const words = (countyName ?? "").trim().split(/\s+/);
	const last = (words[words.length - 1] ?? "").toLowerCase();
	return Object.hasOwn(SCOPE_BY_LAST_WORD, last) ? SCOPE_BY_LAST_WORD[last] : "this area";
}
// packages/records/src/sources/geocoder.ts
const GEOCODER_BASE = "https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress";
function buildUrl(address) {
	return withParams(GEOCODER_BASE, {
		address,
		benchmark: "Public_AR_Current",
		vintage: "Current_Current",
		layers: "Census Tracts,Counties",
		format: "json"
	});
}
function parse(json) {
	if (!isObject(json) || !isObject(json.result) || !Array.isArray(json.result.addressMatches)) throw new ParseError();
	const m = json.result.addressMatches[0];
	if (m === void 0) return { kind: "no-match" };
	if (!isObject(m) || !isObject(m.coordinates) || !isObject(m.geographies)) throw new ParseError();
	const matchedAddress = str(m.matchedAddress);
	const x = m.coordinates.x;
	const y = m.coordinates.y;
	const tracts = m.geographies["Census Tracts"];
	const tract = Array.isArray(tracts) ? tracts[0] : void 0;
	if (matchedAddress === null || typeof x !== "number" || typeof y !== "number" || !isObject(tract)) throw new ParseError();
	const geoid = str(tract.GEOID);
	const state = str(tract.STATE);
	const county = str(tract.COUNTY);
	if (geoid === null || state === null || county === null || !/^\d{11}$/.test(geoid)) throw new ParseError();
	if (!/^\d{2}$/.test(state) || !/^\d{3}$/.test(county)) throw new ParseError();
	const counties = m.geographies.Counties;
	const c0 = Array.isArray(counties) ? counties[0] : void 0;
	const countyName = isObject(c0) ? str(c0.NAME) : null;
	return {
		kind: "match",
		place: {
			matchedAddress,
			housePart: (matchedAddress.split(",")[0] ?? "").trim(),
			zip5: zip5Of(matchedAddress),
			x,
			y,
			state,
			countyFips: `${state}${county}`,
			countyName,
			scopeWord: scopeWordFor(countyName),
			tract: geoid
		}
	};
}
// packages/records/src/sources/nylsl.ts
const NYLSL_BASE = "https://health.data.ny.gov/resource/j63k-4n92.json";
const NYLSL_METADATA = "https://health.data.ny.gov/api/views/j63k-4n92.json";
const NYLSL_DATASET = "https://health.data.ny.gov/d/j63k-4n92";
/** verified.md Part 1: rowsUpdatedAt on Nov 18, 2026. Used when the metadata call fails (01:6.15). */
const NYLSL_FALLBACK_UPDATED = "2026-10-06";
const NYLSL_FIELDS = [
	"locality",
	"street_address",
	"zip_code",
	"current_public_side_sl",
	"customer_sl_material",
	"public_sl_installation_or",
	"customer_sl_installation",
	"sl_category",
	"building_type",
	"note"
];
/** The street name without its suffix, cut to A to Z, 0 to 9 and space (design section 6). */
function streetCore(housePart) {
	const { street } = splitHousePart(housePart);
	const words = street.split(" ").filter((w) => w !== "");
	return (words.length > 1 ? words.slice(0, -1) : words).join(" ").replace(/[^A-Z0-9 ]/g, "").trim();
}
function nylslWhere(housePart, zip5) {
	return `zip_code=${quoteLiteral(zip5)} AND upper(street_address) like ${quoteLiteral(`%${streetCore(housePart)}%`)}`;
}
function nylslUrl(housePart, zip5) {
	return withParams(NYLSL_BASE, {
		$where: nylslWhere(housePart, zip5),
		$select: NYLSL_FIELDS.join(","),
		$limit: String(PAGE_SIZE)
	});
}
/** The source link for the rows used: the dataset filtered to the ZIP and the recorded street address. */
function nylslLink(zip5, streetAddress) {
	return withParams(NYLSL_BASE, { $where: `zip_code=${quoteLiteral(zip5)} AND street_address=${quoteLiteral(streetAddress)}` });
}
/** Parses the rows and keeps only address-level and street-level matches in ZIP5 (01:6.4). */
function parseNylsl(json, housePart, zip5) {
	if (!Array.isArray(json)) throw new ParseError();
	const out = [];
	for (const r of json) {
		if (!isObject(r)) throw new ParseError();
		const row = Object.fromEntries(NYLSL_FIELDS.map((f) => [f, str(r[f])]));
		if (row.zip_code !== zip5 || row.street_address === null) continue;
		const match = matchKind(row.street_address, housePart);
		if (match !== "none") out.push({
			row,
			match
		});
	}
	return out;
}
/** `rowsUpdatedAt` (seconds since the epoch) as YYYY-MM-DD. */
function parseNylslMetadata(json) {
	if (!isObject(json) || typeof json.rowsUpdatedAt !== "number") throw new ParseError();
	return (/* @__PURE__ */ new Date(json.rowsUpdatedAt * 1e3)).toISOString().slice(0, 10);
}
// packages/records/src/sources/openfema.ts
const DISASTERS_BASE = "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries";
const CLAIMS_BASE = "https://www.fema.gov/api/open/v3/NfipClaims";
const DISASTER_SELECT = "disasterNumber,declarationType,incidentType,declarationTitle,declarationDate,incidentBeginDate";
function disasterFilter(state, countyFips) {
	return `fipsStateCode eq '${state}' and fipsCountyCode eq '${countyFips.slice(2)}'`;
}
function disastersUrl(state, countyFips, skip = 0) {
	return withParams(DISASTERS_BASE, {
		$filter: disasterFilter(state, countyFips),
		$select: DISASTER_SELECT,
		$orderby: "declarationDate desc",
		$count: "true",
		$top: String(PAGE_SIZE),
		$skip: String(skip)
	});
}
/** The link shown in the source panel: every declaration for the county. */
function disastersLink(state, countyFips) {
	return withParams(DISASTERS_BASE, {
		$filter: disasterFilter(state, countyFips),
		$orderby: "declarationDate desc"
	});
}
function claimsUrl(zip5, skip = 0) {
	return withParams(CLAIMS_BASE, {
		$filter: `reportedZipCode eq '${zip5}'`,
		$select: "yearOfLoss",
		$top: String(PAGE_SIZE),
		$skip: String(skip),
		$count: "true"
	});
}
function claimsLink(zip5) {
	return withParams(CLAIMS_BASE, {
		$filter: `reportedZipCode eq '${zip5}'`,
		$select: "yearOfLoss"
	});
}
function page(json, entity) {
	if (!isObject(json) || !isObject(json.metadata) || !Array.isArray(json[entity])) throw new ParseError();
	const count = json.metadata.count;
	return {
		count: typeof count === "number" && Number.isFinite(count) ? count : json[entity].length,
		rows: json[entity]
	};
}
function parseDisasterPage(json) {
	const p = page(json, "DisasterDeclarationsSummaries");
	const rows = p.rows.map((r) => {
		if (!isObject(r) || typeof r.disasterNumber !== "number") throw new ParseError();
		return {
			disasterNumber: r.disasterNumber,
			declarationType: str(r.declarationType),
			incidentType: str(r.incidentType),
			declarationTitle: str(r.declarationTitle),
			declarationDate: str(r.declarationDate),
			incidentBeginDate: str(r.incidentBeginDate)
		};
	});
	return {
		count: p.count,
		rows
	};
}
function parseClaimsPage(json) {
	const p = page(json, "NfipClaims");
	const rows = [];
	for (const r of p.rows) {
		if (!isObject(r)) throw new ParseError();
		if (typeof r.yearOfLoss === "number" && Number.isInteger(r.yearOfLoss)) rows.push(r.yearOfLoss);
	}
	return {
		count: p.count,
		rows
	};
}
/**
* Reads page 1, then more pages while a page is full and the budget lasts. A budget that ends between pages
* gives the rows read so far with `complete: false`. A failure on page 1 is a failure.
*/
async function readPages(deps, budget, urlFor, parsePage) {
	const rows = [];
	let count = 0;
	let status = 200;
	for (let skip = 0;; skip += PAGE_SIZE) {
		if (skip > 0 && deps.clock.now() >= budget.deadline) return {
			ok: true,
			value: {
				count,
				rows,
				complete: false
			},
			status
		};
		const got = await getParsed(deps, urlFor(skip), budget, parsePage);
		if (!got.ok) {
			if (skip === 0) return got;
			return {
				ok: true,
				value: {
					count,
					rows,
					complete: false
				},
				status
			};
		}
		status = got.status;
		if (skip === 0) count = got.value.count;
		rows.push(...got.value.rows);
		if (got.value.rows.length < 1e3) return {
			ok: true,
			value: {
				count,
				rows,
				complete: true
			},
			status
		};
	}
}
// packages/records/src/service.ts
const SOURCE_LABELS = {
	flood: "FEMA flood map (National Flood Hazard Layer)",
	nri: "FEMA National Risk Index",
	disasters: "FEMA disaster declarations",
	nylsl: "New York lead service line inventory",
	water: "EPA community water system boundaries",
	radon: "EPA radon zone map",
	claims: "FEMA flood insurance claims (NFIP)"
};
const SOURCE_ORDER = [
	"flood",
	"nri",
	"disasters",
	"nylsl",
	"water",
	"radon",
	"claims"
];
/** The order of the checked list. Source 9 follows the water system it depends on (06:2.1). */
const CHECKED_ORDER = [
	"flood",
	"nri",
	"disasters",
	"nylsl",
	"water",
	"nearby",
	"radon",
	"claims"
];
const NOT_COVERED = { kind: "not-covered" };
/** 01:1.1: trim, collapse white space, remove control characters. */
function cleanAddress(raw) {
	return raw.replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim();
}
/** Turns a parsed answer into a SourceResult, logging one event per call (design section 14). */
async function run(deps, source, url, link, budget, parse, logExtra = {}) {
	const t0 = deps.clock.now();
	const got = await getParsed(deps, url, budget, parse);
	const durationMs = deps.clock.now() - t0;
	if (got.ok) {
		deps.logger.log({
			source,
			kind: "answered",
			status: got.status,
			durationMs,
			...logExtra
		});
		return {
			state: "answered",
			data: got.value,
			fetchedAt: new Date(deps.clock.now()).toISOString(),
			link
		};
	}
	deps.logger.log({
		source,
		kind: got.kind,
		...got.status === void 0 ? {} : { status: got.status },
		durationMs,
		...logExtra
	});
	return {
		state: "failed",
		kind: got.kind,
		message: ""
	};
}
async function cached(deps, cache, key, source, call) {
	const hit = cache.get(key);
	if (hit) {
		deps.logger.log({
			source,
			kind: "cache-hit"
		});
		return hit.value;
	}
	const r = await call();
	if (r.state === "answered") cache.set(key, r, deps.clock.now());
	return r;
}
const PENDING = { state: "pending" };
function finalState(r) {
	if (r.state === "failed") return r.kind === "timeout" ? "timed-out" : "failed";
	if (r.state === "skipped") return "skipped";
	return "answered";
}
function nearbyState(n) {
	if (n.kind === "not-covered") return "skipped";
	if (n.kind === "failed" || n.kind === "timed-out") return n.kind;
	return "answered";
}
/** The line for a failed source (01:13). The flood map after two tries says so (06:8.2). */
function failLine(source, res, scope, others) {
	if (source === "flood" && res.retried) return others ? `${FLOOD_TWICE} ${OTHERS_BELOW}` : FLOOD_TWICE;
	return messageFor(source, res.kind, scope, others);
}
function eventMessage(source, r, scope) {
	if (r.state === "failed") return failLine(source, r, scope, false);
	if (r.state === "skipped") return r.message;
}
/** A source that failed in the previous bundle and is not asked again: the same failure, read back from its line. */
function failedFrom(source, line) {
	const kind = line.startsWith(MESSAGES[source].timeout) ? "timeout" : "error";
	return source === "flood" && line.startsWith("The FEMA flood map did not answer, twice.") ? {
		state: "failed",
		kind,
		message: "",
		retried: true
	} : {
		state: "failed",
		kind,
		message: ""
	};
}
function createRecordsService(deps) {
	const cache = deps.cache ?? new MemoryCache(deps.clock);
	const now = () => new Date(deps.clock.now()).toISOString();
	function startClaims(zip5) {
		return cache.getOrStart(MemoryCache.key("claims", zip5), () => readPagesClaims(zip5), CLAIMS_BUDGET_MS);
	}
	async function readPagesClaims(zip5) {
		const start = deps.clock.now();
		const got = await readPages(deps, {
			perCallMs: CLAIMS_BUDGET_MS,
			deadline: start + CLAIMS_BUDGET_MS
		}, (skip) => claimsUrl(zip5, skip), parseClaimsPage);
		const durationMs = deps.clock.now() - start;
		if (got.ok) {
			deps.logger.log({
				source: "claims",
				kind: "answered",
				status: got.status,
				durationMs
			});
			return {
				state: "answered",
				data: got.value,
				fetchedAt: now(),
				link: claimsLink(zip5)
			};
		}
		deps.logger.log({
			source: "claims",
			kind: got.kind,
			durationMs
		});
		return {
			state: "failed",
			kind: got.kind,
			message: ""
		};
	}
	function claimsFacts(r, place) {
		if (r.state === "answered") {
			const ctx = {
				logger: deps.logger,
				fetchedAt: r.fetchedAt,
				link: r.link
			};
			const out = classifyClaims(r.data, ctx);
			return out.noDataLine === void 0 ? {
				state: "answered",
				fact: out.fact
			} : {
				state: "answered",
				fact: out.fact,
				noDataLine: out.noDataLine
			};
		}
		if (r.state === "failed") return {
			state: "failed",
			message: messageFor("claims", r.kind, place.scopeWord)
		};
		if (r.state === "skipped") return {
			state: "skipped",
			message: r.message
		};
		return { state: "pending" };
	}
	async function lookup(rawAddress, options = {}) {
		const address = cleanAddress(rawAddress);
		if (address === "" || address.length > 200) return {
			state: "refused",
			message: ADDRESS_HELP
		};
		const deadline = deps.clock.now() + LOOKUP_BUDGET_MS;
		const geo = await cached(deps, cache, MemoryCache.key("geocoder", normalizeForMatch(address)), "geocoder", () => run(deps, "geocoder", buildUrl(address), buildUrl(address), {
			perCallMs: GEOCODER_BUDGET_MS,
			deadline
		}, parse));
		if (geo.state !== "answered") return {
			state: "refused",
			message: messageFor("geocoder", geo.state === "failed" ? geo.kind : "error", "this area")
		};
		if (geo.data.kind === "no-match") return {
			state: "refused",
			message: messageFor("geocoder", "no data", "this area")
		};
		return {
			state: "bundle",
			bundle: await readAll(geo.data.place, deadline, options.onProgress ? { onProgress: options.onProgress } : {})
		};
	}
	/** 06:5.2: asks one source again for the place of `previous`, inside a new 9 second budget, and returns the merged bundle. */
	async function retrySource(source, previous, options = {}) {
		const deadline = deps.clock.now() + LOOKUP_BUDGET_MS;
		return readAll(previous.place, deadline, {
			prev: previous,
			target: source,
			...options.onProgress ? { onProgress: options.onProgress } : {}
		});
	}
	/** Source 2 with its one retry (06:8.1). */
	async function runFlood(x, y, budget) {
		const t0 = deps.clock.now();
		const got = await getWithBackoff(deps, floodUrl(x, y), budget, parseFlood);
		const durationMs = deps.clock.now() - t0;
		if (got.ok) {
			deps.logger.log({
				source: "flood",
				kind: "answered",
				status: got.status,
				durationMs
			});
			return {
				state: "answered",
				data: got.value,
				fetchedAt: now(),
				link: floodUrl(x, y, "html")
			};
		}
		deps.logger.log({
			source: "flood",
			kind: got.kind,
			...got.status === void 0 ? {} : { status: got.status },
			durationMs
		});
		return got.tries === 2 ? {
			state: "failed",
			kind: got.kind,
			message: "",
			retried: true
		} : {
			state: "failed",
			kind: got.kind,
			message: ""
		};
	}
	/**
	* Reads every record source for a place (01:11). In a lookup every source is asked. In a retry only `target` is
	* asked; the others come from the cache, or, when they failed before and are not in the cache, stay failed.
	*/
	async function readAll(place, deadline, plan) {
		const { x, y, tract, countyFips, state, zip5, housePart } = place;
		const budget = {
			perCallMs: SOURCE_BUDGET_MS,
			deadline
		};
		const { prev, target } = plan;
		const scope = place.scopeWord;
		const skipped = (message) => Promise.resolve({
			state: "skipped",
			message
		});
		const raw = {
			flood: PENDING,
			nri: PENDING,
			disasters: PENDING,
			nylsl: PENDING,
			water: PENDING,
			radon: PENDING
		};
		let nearbyNow = prev?.nearby ?? NOT_COVERED;
		let claimsNow = prev?.claims ?? { state: "pending" };
		const tell = (source, st, message) => {
			const cb = plan.onProgress;
			if (!cb || target !== void 0 && source !== target) return;
			const e = {
				source,
				state: st,
				...message ? { message } : {},
				...st === "asking" ? {} : { partial: assemble(place, { ...raw }, claimsNow, nearbyNow, silentLogger) }
			};
			try {
				cb(e);
			} catch {}
		};
		const track = (source, p) => {
			tell(source, "asking");
			return p.then((r) => {
				raw[source] = r;
				tell(source, finalState(r), eventMessage(source, r, scope));
				return r;
			});
		};
		const reuse = (source, key, call) => {
			if (!prev || source === target) return cached(deps, cache, key, source, call);
			const hit = cache.get(key);
			if (hit) {
				deps.logger.log({
					source,
					kind: "cache-hit"
				});
				return Promise.resolve(hit.value);
			}
			const row = prev.checked.find((c) => c.source === source);
			if (row?.result === "failed") return Promise.resolve(failedFrom(source, row.line));
			return cached(deps, cache, key, source, call);
		};
		const claimsStart = prev || zip5 === null ? null : startClaims(zip5);
		const floodP = track("flood", reuse("flood", MemoryCache.key("flood", String(x), String(y)), () => runFlood(x, y, budget)));
		const nriP = track("nri", reuse("nri", MemoryCache.key("nri", tract), () => run(deps, "nri", nriUrl(tract), nriUrl(tract, "html"), budget, parseNri, { tract })));
		const disastersP = track("disasters", state === "09" ? skipped(CONNECTICUT_DISASTERS) : reuse("disasters", MemoryCache.key("disasters", countyFips), async () => {
			const start = deps.clock.now();
			const got = await readPages(deps, budget, (skip) => disastersUrl(state, countyFips, skip), parseDisasterPage);
			const durationMs = deps.clock.now() - start;
			deps.logger.log({
				source: "disasters",
				kind: got.ok ? "answered" : got.kind,
				durationMs,
				countyFips
			});
			return got.ok ? {
				state: "answered",
				data: got.value,
				fetchedAt: now(),
				link: disastersLink(state, countyFips)
			} : {
				state: "failed",
				kind: got.kind,
				message: ""
			};
		}));
		const nylslP = track("nylsl", state !== "36" ? skipped(NYLSL_OUTSIDE_NY) : zip5 === null ? skipped(NO_ZIP) : reuse("nylsl", MemoryCache.key("nylsl", housePart, zip5), async () => {
			const [rows, meta] = await Promise.all([run(deps, "nylsl", nylslUrl(housePart, zip5), NYLSL_DATASET, budget, (j) => parseNylsl(j, housePart, zip5)), getParsed(deps, NYLSL_METADATA, budget, parseNylslMetadata)]);
			if (rows.state !== "answered") return rows;
			return {
				...rows,
				data: {
					rows: rows.data,
					updated: meta.ok ? meta.value : NYLSL_FALLBACK_UPDATED
				}
			};
		}));
		const waterP = track("water", reuse("water", MemoryCache.key("water", String(x), String(y)), () => run(deps, "water", waterUrl(x, y), waterUrl(x, y, "html"), budget, parseWater)));
		const radonP = track("radon", reuse("radon", MemoryCache.key("radon", String(x), String(y)), () => run(deps, "radon", radonUrl(x, y), radonUrl(x, y, "html"), budget, parseRadon)));
		const nearbyP = prev && target !== "nearby" && target !== "water" ? Promise.resolve(prev.nearby) : waterP.then(async (w) => {
			tell("nearby", "asking");
			const n = await readNearby(w, x, y, budget);
			nearbyNow = n;
			tell("nearby", nearbyState(n), n.kind === "failed" || n.kind === "timed-out" ? nearbyCheckedLine(n) : void 0);
			return n;
		});
		let claimsRetry = null;
		if (!prev) {
			tell("claims", "asking");
			if (claimsStart === null) {
				claimsNow = {
					state: "skipped",
					message: NO_ZIP
				};
				tell("claims", "skipped", NO_ZIP);
			} else claimsStart.promise.then((r) => {
				claimsNow = claimsFacts(r, place);
				tell("claims", finalState(r), eventMessage("claims", r, scope));
			});
		} else if (target === "claims" && zip5 !== null) {
			tell("claims", "asking");
			claimsRetry = startClaims(zip5).promise.then((r) => {
				claimsNow = claimsFacts(r, place);
				tell("claims", finalState(r), eventMessage("claims", r, scope));
				return claimsNow;
			});
		}
		const [flood, nri, disasters, nylsl, water, radon, nearby] = await Promise.all([
			floodP,
			nriP,
			disastersP,
			nylslP,
			waterP,
			radonP,
			nearbyP
		]);
		let claims;
		if (prev) claims = claimsRetry ? await claimsRetry : prev.claims;
		else if (claimsStart === null) claims = {
			state: "skipped",
			message: NO_ZIP
		};
		else {
			const settled = claimsStart.settled ?? await settledNow(claimsStart.promise);
			claims = settled === void 0 ? { state: "pending" } : claimsFacts(settled, place);
			if (settled === void 0) deps.logger.log({
				source: "claims",
				kind: "pending"
			});
		}
		return assemble(place, {
			flood,
			nri,
			disasters,
			nylsl,
			water,
			radon
		}, claims, nearby, deps.logger);
	}
	/** Source 9: counts only, for the first covered PWSID the water system names (06:2.1, 06:2.2, 06:2.7). */
	async function readNearby(water, x, y, budget) {
		if (water.state !== "answered") return NOT_COVERED;
		const s = water.data.map((f) => coveredSystem(f.PWSID)).find((c) => c !== void 0);
		if (!s) return NOT_COVERED;
		const key = MemoryCache.key("nearby", s.pwsid, String(x), String(y));
		const hit = cache.get(key);
		if (hit) {
			deps.logger.log({
				source: "nearby",
				kind: "cache-hit"
			});
			return hit.value;
		}
		const t0 = deps.clock.now();
		const got = await Promise.all(s.fields.map((f) => getParsed(deps, nearbyUrl(s, f.field, x, y), budget, (j) => parseNearby(j, f.field))));
		const durationMs = deps.clock.now() - t0;
		const sides = [];
		for (const [i, g] of got.entries()) {
			if (!g.ok) {
				deps.logger.log({
					source: "nearby",
					kind: g.kind,
					...g.status === void 0 ? {} : { status: g.status },
					durationMs
				});
				return {
					kind: g.kind === "timeout" ? "timed-out" : "failed",
					system: systemInfo(s),
					message: nearbyMessage(s.name, g.kind)
				};
			}
			const f = s.fields[i];
			sides.push({
				side: f.side,
				field: f.field,
				classes: g.value,
				total: g.value.reduce((n, c) => n + c.count, 0)
			});
		}
		deps.logger.log({
			source: "nearby",
			kind: "answered",
			status: got[0]?.ok ? got[0].status : 200,
			durationMs
		});
		const r = buildNearby(s, sides, now());
		cache.set(key, r, deps.clock.now());
		return r;
	}
	/** Builds the bundle from the results. Pure apart from the logger, so the progress events can build partial bundles with a silent one. */
	function assemble(place, r, claims, nearby, logger) {
		const findings = [];
		const quietRooms = [];
		const letterFacts = [];
		const checked = [];
		const messages = [];
		let floodInsuranceStatement = false;
		const scope = place.scopeWord;
		const ctx = (res, version) => version === void 0 ? {
			logger,
			fetchedAt: res.fetchedAt,
			link: res.link
		} : {
			logger,
			fetchedAt: res.fetchedAt,
			link: res.link,
			version
		};
		const results = {
			...r,
			claims
		};
		const answeredCount = SOURCE_ORDER.filter((s) => results[s].state === "answered").length;
		const fail = (source, res) => {
			if (res.state === "failed") {
				const m = failLine(source, res, scope, answeredCount > 0);
				messages.push(m);
				checked.push({
					source,
					label: SOURCE_LABELS[source],
					result: "failed",
					line: m
				});
			} else if (res.state === "skipped") {
				messages.push(res.message);
				checked.push({
					source,
					label: SOURCE_LABELS[source],
					result: "skipped",
					line: res.message
				});
			}
		};
		const ok = (source, result, line) => {
			checked.push({
				source,
				label: SOURCE_LABELS[source],
				result,
				line
			});
		};
		let serviceLineFinding = null;
		let locality = null;
		const hazardFindings = [];
		let floodFinding = null;
		let radonFinding = null;
		if (r.flood.state === "answered") {
			const out = classifyFlood(r.flood.data, ctx(r.flood));
			floodInsuranceStatement = out.floodInsuranceStatement;
			floodFinding = out.finding;
			if (out.quiet) quietRooms.push(out.quiet);
			ok("flood", r.flood.data.length === 0 ? "no data" : "answered", (out.finding ?? out.quiet).line);
		} else fail("flood", r.flood);
		if (r.nri.state === "answered") {
			if (r.nri.data === null) {
				const line = messageFor("nri", "no data", scope);
				messages.push(line);
				ok("nri", "no data", line);
			} else {
				const out = classifyHazards(r.nri.data, ctx(r.nri, r.nri.data.NRI_VER ?? void 0));
				hazardFindings.push(...out.findings);
				quietRooms.push(...out.quiet);
				const high = out.findings.length;
				ok("nri", "answered", `The FEMA National Risk Index rates ${high} of 18 hazards Very High or Relatively High for this census tract.`);
			}
		} else fail("nri", r.nri);
		if (r.disasters.state === "answered") {
			const out = classifyDisasters(r.disasters.data, scope, ctx(r.disasters));
			quietRooms.push(out.quiet);
			if (out.fact) letterFacts.push(out.fact);
			ok("disasters", out.fact ? "answered" : "no data", out.quiet.line);
		} else fail("disasters", r.disasters);
		if (r.nylsl.state === "answered") {
			const year = deps.currentYear ?? new Date(deps.clock.now()).getUTCFullYear();
			const data = r.nylsl.data;
			const zip5 = place.zip5 ?? "";
			const out = classifyServiceLine(data.rows, {
				...ctx(r.nylsl, `rows updated ${data.updated}`),
				currentYear: year,
				linkFor: (street) => street === "" ? r.nylsl.state === "answered" ? r.nylsl.link : NYLSL_DATASET : nylslLink(zip5, street)
			});
			serviceLineFinding = out.finding;
			locality = out.locality;
			if (out.quiet) quietRooms.push(out.quiet);
			ok("nylsl", data.rows.length === 0 ? "no data" : "answered", (out.finding ?? out.quiet).line);
		} else fail("nylsl", r.nylsl);
		let waterKnown = false;
		if (r.water.state === "answered") {
			const fact = classifyWater(r.water.data, ctx(r.water));
			if (fact) {
				waterKnown = true;
				letterFacts.push(fact);
				ok("water", "answered", fact.line);
			} else ok("water", "no data", messageFor("water", "no data", scope));
		} else fail("water", r.water);
		if (nearby.kind !== "not-covered") {
			const line = nearbyCheckedLine(nearby);
			const failed = nearby.kind === "failed" || nearby.kind === "timed-out";
			if (failed) messages.push(line);
			checked.push({
				source: "nearby",
				label: nearbyLabel(nearby.system.name),
				result: failed ? "failed" : "answered",
				line
			});
		}
		if (serviceLineFinding && !waterKnown) letterFacts.push(waterUnknown(locality, {
			logger,
			fetchedAt: serviceLineFinding.fetchedAt,
			link: serviceLineFinding.link
		}));
		if (r.radon.state === "answered") {
			const out = classifyRadon(r.radon.data, scope, ctx(r.radon, "EPA's Map of Radon Zones, 1993"));
			radonFinding = out.finding;
			if (out.quiet) quietRooms.push(out.quiet);
			ok("radon", r.radon.data === null ? "no data" : "answered", (out.finding ?? out.quiet).line);
		} else fail("radon", r.radon);
		if (claims.state === "answered") ok("claims", claims.fact ? "answered" : "no data", claims.fact?.line ?? claims.noDataLine ?? "");
		else if (claims.state === "pending") ok("claims", "pending", CLAIMS_PENDING);
		else {
			messages.push(claims.message);
			ok("claims", claims.state === "failed" ? "failed" : "skipped", claims.message);
		}
		if (serviceLineFinding) findings.push(serviceLineFinding);
		findings.push(...hazardFindings);
		if (floodFinding) findings.push(floodFinding);
		if (radonFinding) findings.push(radonFinding);
		checked.sort((a, b) => CHECKED_ORDER.indexOf(a.source) - CHECKED_ORDER.indexOf(b.source));
		return {
			version: 1,
			place: {
				...place,
				matchedAddress: cleanValue(place.matchedAddress)
			},
			findings,
			quietRooms,
			letterFacts,
			claims,
			nearby,
			checked,
			messages,
			floodInsuranceStatement,
			quietHouseLine: findings.length === 0 ? QUIET_HOUSE_LINE : null
		};
	}
	async function claimsFor(zip5) {
		if (!/^\d{5}$/.test(zip5)) return {
			state: "failed",
			message: messageFor("claims", "error", "this area")
		};
		return claimsFacts(await startClaims(zip5).promise, { scopeWord: "this area" });
	}
	return {
		lookup,
		claims: claimsFor,
		retrySource
	};
}
/** The value of a promise if it has already settled, without waiting for anything else. */
async function settledNow(p) {
	const marker = Symbol("pending");
	const r = await Promise.race([p, Promise.resolve(marker)]);
	return r === marker ? void 0 : r;
}
[...HAZARDS.map(([c]) => c)];
[...HAZARDS.map(([code, name]) => ({
	re: new RegExp(`(?<![a-z])${name.toLowerCase().replace(" ", "\\s+")}`, "i"),
	owners: /* @__PURE__ */ new Set([code])
}))];
[
	"You write short lines for the ghosts on a page about the public records for a US address. Each ghost stands for one record.",
	"For each item, write one sentence that the ghost says in the first person, in its own voice, under 90 characters.",
	"The page shows the record beside the line, so do not repeat it. No numbers, no digits, no number words and no dates.",
	"Name no hazard other than the ghost's own.",
	"For a ghost whose pipe material is not yet identified, never say lead.",
	"Never use the words safe, safely, safety, risk-free, no risk or your, and never say this house, this home or this building.",
	"Stay calm. No exclamation marks, no dashes other than hyphens, no emoji.",
	"Answer with one JSON object that maps each item id to its line, and nothing else."
].join(" ");
// packages/web/src/rooms.ts
const ROOM_LABELS = {
	roof: "Roof, eaves and shutters",
	attic: "Attic",
	walls: "Walls and windows",
	ground: "Ground floor",
	basement: "Basement and cellar",
	yard: "Yard and foundation"
};
const HAZARD_ROOM = {
	HRCN: "roof",
	SWND: "roof",
	TRND: "roof",
	HAIL: "roof",
	LTNG: "roof",
	WFIR: "roof",
	CWAV: "walls",
	HWAV: "walls",
	WNTW: "walls",
	ISTM: "walls",
	IFLD: "ground",
	CFLD: "ground",
	TSUN: "ground",
	ERQK: "yard",
	LNDS: "yard",
	AVLN: "yard",
	VLCN: "yard",
	DRGT: "yard"
};
/** Total over every finding and quiet room kind (02:3.2). */
function roomFor(item) {
	switch (item.kind) {
		case "service-line":
		case "radon": return "basement";
		case "flood-zone": return "ground";
		case "disaster-history": return "attic";
		case "hazard": return item.hazard ? HAZARD_ROOM[item.hazard] : "yard";
	}
}
const HAZARD_GHOST_NAMES = {
	HRCN: "The Shutter Puller",
	SWND: "The Gust at the Door",
	TRND: "The Funnel in the Chimney",
	HAIL: "The Roof Drummer",
	LTNG: "The Spark on the Ridge",
	WFIR: "The Smoke at the Eaves",
	CWAV: "The Frost on the Glass",
	HWAV: "The Heat in the Walls",
	WNTW: "The Snow on the Sill",
	ISTM: "The Ice on the Wires",
	IFLD: "The Rising Water",
	CFLD: "The Salt Tide",
	TSUN: "The Long Wave",
	ERQK: "The Shaking Ground",
	LNDS: "The Sliding Hill",
	AVLN: "The Snow Slide",
	VLCN: "The Ash Fall",
	DRGT: "The Dry Well"
};
/** The fixed ghost name for a finding (02:3.4). */
function ghostName(f) {
	if (f.kind === "service-line") return f.record.category === "unknown" ? "The Unnamed Pipe" : "The Pipe Keeper";
	if (f.kind === "radon") return "The Cellar Breath";
	if (f.kind === "flood-zone") return "The Floorboard Tide";
	return f.hazard ? HAZARD_GHOST_NAMES[f.hazard] : "The Unnamed Hazard";
}
// scripts/lib/address.ts
const SUFFIXES = [
	"ST",
	"STREET",
	"AVE",
	"AV",
	"AVENUE",
	"RD",
	"ROAD",
	"BLVD",
	"BOULEVARD",
	"DR",
	"DRIVE",
	"LN",
	"LANE",
	"CT",
	"COURT",
	"PL",
	"PLACE",
	"WAY",
	"TER",
	"TERRACE",
	"PKWY",
	"PARKWAY",
	"HWY",
	"HIGHWAY",
	"CIR",
	"CIRCLE",
	"SQ",
	"SQUARE",
	"TRL",
	"TRAIL",
	"PIKE",
	"ALY",
	"ALLEY",
	"LOOP",
	"ROW",
	"CRES",
	"CRESCENT",
	"PLZ",
	"PLAZA",
	"EXPY",
	"TPKE",
	"TURNPIKE",
	"BROADWAY"
];
const SUFFIX_FULL = {
	STREET: "ST",
	AVENUE: "AVE",
	AV: "AVE",
	ROAD: "RD",
	BOULEVARD: "BLVD",
	DRIVE: "DR",
	LANE: "LN",
	COURT: "CT",
	PLACE: "PL",
	TERRACE: "TER",
	PARKWAY: "PKWY",
	HIGHWAY: "HWY",
	CIRCLE: "CIR",
	SQUARE: "SQ",
	TRAIL: "TRL",
	ALLEY: "ALY",
	CRESCENT: "CRES",
	PLAZA: "PLZ",
	TURNPIKE: "TPKE"
};
const ALLOWED_ADDRESSES = ["1300 PERDIDO ST"];
function addressPattern() {
	const suffix = String.raw`(?:` + SUFFIXES.join("|") + String.raw`)\b\.?`;
	return new RegExp(String.raw`\b\d{1,6}[A-Za-z]?(?:-\d{1,5})?(?:\s+[A-Za-z0-9.'#&]+){0,4}?\s+` + suffix + String.raw`(?:\s+` + suffix + `)*`, "gi");
}
function normalizeAddress(raw) {
	const words = raw.toUpperCase().replace(/\./g, "").trim().split(/\s+/);
	const last = words[words.length - 1] ?? "";
	words[words.length - 1] = SUFFIX_FULL[last] ?? last;
	return words.join(" ");
}
function isAllowedAddress(raw) {
	const normalized = normalizeAddress(raw);
	if (ALLOWED_ADDRESSES.includes(normalized)) return true;
	const words = normalized.split(" ");
	return words.length === 3 && words[1] === "EXAMPLE";
}
/** Every street address in the text, allowed ones included, with where it is. */
function findAllAddresses(text) {
	return [...text.matchAll(addressPattern())].map((m) => ({
		index: m.index ?? 0,
		text: m[0]
	}));
}
// packages/mcp/src/quasi.ts
const DATE = String.raw`(?:\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{4}|\d{4}-\d{2}(?!\d))`;
const ZIP = String.raw`(?<!\d)\d{5}(?:-\d{4})?(?!\d)`;
const ZIP_DATE = new RegExp(String.raw`${ZIP}[^\n]{0,40}?${DATE}|${DATE}[^\n]{0,40}?${ZIP}`, "g");
const DECIMAL = String.raw`-?\d{1,3}\.\d{4,}`;
const COORDS = new RegExp(String.raw`(${DECIMAL})[^\d\n]{1,30}?(${DECIMAL})`, "g");
const TRACT = /(?<![\d.])\d{11}(?![\d.])/g;
const IP = /(?<![\d.])(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?![\d.])/g;
const LOCID = /\blocid\b/gi;
const KEY = /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bghp_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{20,}/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
function isLatLon(a, b) {
	const lat = (v) => Math.abs(v) <= 90;
	const lon = (v) => Math.abs(v) <= 180;
	return lat(a) && lon(b) || lon(a) && lat(b);
}
function findQuasi(text, opts = {}) {
	const hits = [];
	const allowed = (value) => (opts.allowValues ?? []).some((v) => v === value || value.includes(v));
	const push = (kind, m) => {
		if (!allowed(m[0])) hits.push({
			kind,
			index: m.index ?? 0,
			length: m[0].length
		});
	};
	for (const a of findAllAddresses(text)) {
		if (opts.allowTestAddresses && isAllowedAddress(a.text)) continue;
		if (!allowed(a.text)) hits.push({
			kind: "address",
			index: a.index,
			length: a.text.length
		});
	}
	for (const m of text.matchAll(ZIP_DATE)) push("zip-date", m);
	for (const m of text.matchAll(COORDS)) if (isLatLon(Number(m[1]), Number(m[2]))) push("coordinates", m);
	for (const m of text.matchAll(TRACT)) push("tract", m);
	for (const m of text.matchAll(IP)) push("ip", m);
	for (const m of text.matchAll(LOCID)) push("locid", m);
	for (const m of text.matchAll(KEY)) push("key", m);
	for (const m of text.matchAll(EMAIL)) push("email", m);
	return hits.sort((a, b) => a.index - b.index);
}
// packages/mcp/src/tools.ts
const COUNT_ONLY = "This tool answers with counts only. It does not return an address, a tract id, a ZIP code with a date, coordinates or a Locid.";
const GUARD_REFUSAL = "The answer held a value that could point to one home, so it was not sent. The tools answer with counts, ghost names and scope words only.";
/** Field names a caller may not ask for in any argument value (05:2.6). */
const QUASI_FIELD_WORDS = /\b(locid|tract|geoid|coordinates?|latitude|longitude|lat|lon|lng|matched ?address|house ?number|street_address|zip_code|date of loss|dateofloss|ip address)\b/i;
const TOOLS = [
	{
		name: "records_for_address",
		description: "Reads the public records for one US address with the What Haunts This House records service and answers with counts only: the ghost names with their source and scope word, the number of quiet rooms, the number of disaster declarations for the county, whether the flood insurance statement applies, and each source checked with its result. It never returns the address, the ZIP code, the tract id, the coordinates or a date.",
		inputSchema: {
			type: "object",
			properties: { address: {
				type: "string",
				maxLength: 200,
				description: "A US street address, for example 1300 Perdido St, New Orleans, LA 70112."
			} },
			required: ["address"],
			additionalProperties: false
		}
	},
	{
		name: "claims_count",
		description: "The number of FEMA NFIP flood insurance claims recorded in one ZIP code, and the number of years with a claim. It does not echo the ZIP code and lists no year.",
		inputSchema: {
			type: "object",
			properties: { zip5: {
				type: "string",
				pattern: "^[0-9]{5}$",
				description: "A 5-digit ZIP code."
			} },
			required: ["zip5"],
			additionalProperties: false
		}
	},
	{
		name: "explain_ghost",
		description: "Explains one ghost of What Haunts This House by its name, its National Risk Index hazard code or a plain word such as radon, flood, lead or hurricane: the record it comes from, the rating rule that makes it a ghost, its scope word, its room and its source link. No network call.",
		inputSchema: {
			type: "object",
			properties: { ghost: {
				type: "string",
				maxLength: 80,
				description: "A ghost name such as \"The Shutter Puller\", a hazard code such as HRCN, or a plain word such as radon."
			} },
			required: ["ghost"],
			additionalProperties: false
		}
	}
];
function text(value, isError = false) {
	const t = typeof value === "string" ? value : JSON.stringify(value, null, 2);
	return isError ? {
		content: [{
			type: "text",
			text: t
		}],
		isError: true
	} : { content: [{
		type: "text",
		text: t
	}] };
}
/** 05:2.7: the output guard. A hit anywhere sends the refusal instead, never part of the answer. */
function guard(result) {
	return findQuasi(result.content.map((c) => c.text).join("\n")).length > 0 ? text(GUARD_REFUSAL, true) : result;
}
/** The words for a scope, as the page writes them (H1). */
function scopeWords(scope, county) {
	switch (scope) {
		case "tract": return "this census tract";
		case "county": return county;
		case "zip": return "in this ZIP code";
		case "street": return "this street";
		case "point": return "the address point";
		case "address": return "this address";
	}
}
/** 05:2.3: the count-only summary of one bundle. */
function summarize(b) {
	const disasters = b.letterFacts.find((f) => f.kind === "disaster-history");
	return {
		ghosts: b.findings.map((f) => ({
			name: ghostName(f),
			kind: f.kind,
			source: SOURCE_LABELS[f.source],
			scope: scopeWords(f.scope, b.place.scopeWord),
			room: ROOM_LABELS[roomFor(f)],
			...f.kind === "hazard" && typeof f.record.rating === "string" ? { rating: f.record.rating } : {}
		})),
		quietRooms: b.quietRooms.length,
		disasterDeclarations: disasters && disasters.kind === "disaster-history" ? disasters.declarations.length : null,
		declarationsScope: b.place.scopeWord,
		floodInsuranceStatement: b.floodInsuranceStatement,
		sources: b.checked.map((c) => ({
			source: c.label,
			result: c.result
		})),
		note: b.findings.length === 0 ? "No high ratings on these records. Each source checked is listed with its result." : "Counts only. Each ghost is one public record rated high for this place. Ask explain_ghost about any name."
	};
}
/** 05:2.4: the claims count and the number of years with a claim. No ZIP code and no year. */
function claimsSummary(c) {
	if (c.state === "answered") {
		if (c.fact === null) return {
			claims: 0,
			yearsWithClaims: 0,
			scope: "in this ZIP code"
		};
		return {
			claims: c.fact.count,
			yearsWithClaims: c.fact.years ? c.fact.years.filter((y) => y.count > 0).length : null,
			scope: "in this ZIP code"
		};
	}
	if (c.state === "pending") return "The FEMA flood insurance claims did not answer in time.";
	return c.message;
}
const SPECIAL_GHOSTS = {
	"the pipe keeper": {
		record: "The New York State Lead Service Line Inventory row for the address: the material of the public and customer sides, and the installation dates the water system recorded.",
		ratingRule: "A ghost when the inventory lists the line as lead or as galvanized requiring replacement. New York State only.",
		scope: "this address, or this street when the row has no house number",
		room: ROOM_LABELS.basement,
		link: "https://health.data.ny.gov/d/j63k-4n92"
	},
	"the unnamed pipe": {
		record: "The New York State Lead Service Line Inventory row for the address.",
		ratingRule: "A ghost when the water system has not yet identified the line's material. The page never calls such a line lead or non-lead.",
		scope: "this address, or this street when the row has no house number",
		room: ROOM_LABELS.basement,
		link: "https://health.data.ny.gov/d/j63k-4n92"
	},
	"the cellar breath": {
		record: "The EPA Map of Radon Zones (1993) for the county.",
		ratingRule: "A ghost when the county is in radon zone 1. Zones 2 and 3 are quiet rooms. EPA advises testing every home.",
		scope: "this county, this parish or this borough, from the Census county name",
		room: ROOM_LABELS.basement,
		link: RADON_BASE.replace(/\/query$/, "")
	},
	"the floorboard tide": {
		record: "The FEMA National Flood Hazard Layer flood zone at the address point (layer 28).",
		ratingRule: "A ghost when the point is in a special flood hazard area (SFHA_TF is \"T\"). The page then says a federally backed mortgage there requires flood insurance.",
		scope: "the address point",
		room: ROOM_LABELS.ground,
		link: FLOOD_BASE.replace(/\/query$/, "")
	}
};
/** 06:12.4: plain words a person may use for a ghost that is not a National Risk Index hazard. */
const PLAIN_WORDS = {
	radon: "the cellar breath",
	"radon zone": "the cellar breath",
	flood: "the floorboard tide",
	"flood zone": "the floorboard tide",
	"flood hazard area": "the floorboard tide",
	"special flood hazard area": "the floorboard tide",
	lead: "the pipe keeper",
	"lead pipe": "the pipe keeper",
	"lead service line": "the pipe keeper",
	"service line": "the pipe keeper",
	galvanized: "the pipe keeper",
	"unknown service line": "the unnamed pipe",
	"unknown pipe": "the unnamed pipe"
};
/** The ghost names and hazard codes the tool accepts, for its error message. */
const EXPLAIN_HELP = `No ghost has that name. Ghost names: ${[
	"The Pipe Keeper",
	"The Unnamed Pipe",
	"The Cellar Breath",
	"The Floorboard Tide",
	...HAZARDS.map(([code]) => HAZARD_GHOST_NAMES[code])
].join(", ")}. Hazard codes: ${HAZARDS.map(([code, hazard]) => `${code} (${hazard.toLowerCase()})`).join(", ")}. Plain words such as radon, flood, lead or hurricane work too.`;
function titleCase(s) {
	return s.replace(/\b\w/g, (c) => c.toUpperCase());
}
/** The query as typed, and with a plural ending taken off ("hurricanes", "tornadoes"). */
function queryForms(ghost) {
	const q = ghost.trim().toLowerCase().replace(/\s+/g, " ");
	const forms = [q];
	if (q.endsWith("es")) forms.push(q.slice(0, -2));
	if (q.endsWith("s")) forms.push(q.slice(0, -1));
	return forms;
}
/** 05:2.5: no network call. 06:12.4: plain words too. */
function explainGhost(ghost) {
	for (const form of queryForms(ghost)) {
		const found = explainOne(form);
		if (found) return found;
	}
	return null;
}
function explainOne(q) {
	const key = PLAIN_WORDS[q] ?? q;
	const special = SPECIAL_GHOSTS[key];
	if (special) return {
		name: titleCase(key),
		...special
	};
	for (const [code, hazard] of HAZARDS) {
		const name = HAZARD_GHOST_NAMES[code];
		if (q === code.toLowerCase() || q === name.toLowerCase() || q === hazard.toLowerCase()) return {
			name,
			record: `The FEMA National Risk Index (December 2025) rating for ${hazard.toLowerCase()} (${code}_RISKR) for the census tract.`,
			ratingRule: "A ghost when the tract is rated \"Very High\" or \"Relatively High\". Every other rating is a quiet room.",
			scope: "this census tract",
			room: ROOM_LABELS[HAZARD_ROOM[code]],
			link: NRI_BASE.replace(/\/query$/, "")
		};
	}
	return null;
}
/** 05:2.6: an argument outside the schema, or a value that names a quasi-identifier field. */
function checkArgs(name, args) {
	if (typeof args !== "object" || args === null || Array.isArray(args)) return COUNT_ONLY;
	const tool = TOOLS.find((t) => t.name === name);
	const allowedKeys = Object.keys(tool.inputSchema.properties);
	for (const [k, v] of Object.entries(args)) {
		if (!allowedKeys.includes(k)) return COUNT_ONLY;
		if (typeof v !== "string") return COUNT_ONLY;
		if (QUASI_FIELD_WORDS.test(v)) return COUNT_ONLY;
	}
	for (const k of tool.inputSchema.required) if (typeof args[k] !== "string") return COUNT_ONLY;
	if (name === "records_for_address" && (args.address.length > 200 || args.address.trim() === "")) return COUNT_ONLY;
	if (name === "claims_count" && !/^\d{5}$/.test(args.zip5)) return "claims_count takes one 5-digit ZIP code.";
	if (name === "explain_ghost" && args.ghost.length > 80) return COUNT_ONLY;
	return null;
}
async function callTool(name, args, deps) {
	const tool = TOOLS.find((t) => t.name === name);
	if (!tool) return text(`There is no tool named ${JSON.stringify(name).slice(0, 60)}. The tools are records_for_address, claims_count and explain_ghost.`, true);
	const refused = checkArgs(tool.name, args);
	if (refused) return text(refused, true);
	const a = args;
	switch (tool.name) {
		case "records_for_address": {
			const r = await deps.svc.lookup(a.address);
			if (r.state === "refused") return guard(text(r.message, true));
			return guard(text(summarize(r.bundle)));
		}
		case "claims_count": {
			const s = claimsSummary(await deps.svc.claims(a.zip5));
			return guard(typeof s === "string" ? text(s, true) : text(s));
		}
		case "explain_ghost": {
			const e = explainGhost(a.ghost);
			return guard(e ? text(e) : text(EXPLAIN_HELP, true));
		}
	}
}
// packages/mcp/src/protocol.ts
const PROTOCOL_VERSION = "2025-06-18";
const SERVER_INFO = {
	name: "haunted-records",
	version: "0.1.0"
};
const INSTRUCTIONS = "Read-only, count-only tools over the public records What Haunts This House reads for a US address. Answers hold ghost names, scope words, counts and source names, never an address, a ZIP code with a date, coordinates, a tract id or a Locid. Write about the records calmly, with the scope word each tool gives (\"this census tract\", \"this parish\", \"in this ZIP code\"), and never call a place safe.";
/** One message in, at most one reply out. Notifications get no reply. */
async function handleMessage(line, deps) {
	let req;
	try {
		req = JSON.parse(line);
	} catch {
		return {
			jsonrpc: "2.0",
			id: null,
			error: {
				code: -32700,
				message: "Parse error"
			}
		};
	}
	if (typeof req !== "object" || req === null || typeof req.method !== "string") return {
		jsonrpc: "2.0",
		id: req?.id ?? null,
		error: {
			code: -32600,
			message: "Invalid request"
		}
	};
	const isNotification = req.id === void 0;
	const id = req.id ?? null;
	const ok = (result) => isNotification ? null : {
		jsonrpc: "2.0",
		id,
		result
	};
	switch (req.method) {
		case "initialize": return ok({
			protocolVersion: PROTOCOL_VERSION,
			capabilities: { tools: { listChanged: false } },
			serverInfo: SERVER_INFO,
			instructions: INSTRUCTIONS
		});
		case "notifications/initialized":
		case "notifications/cancelled": return null;
		case "ping": return ok({});
		case "tools/list": return ok({ tools: TOOLS.map((t) => ({
			...t,
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: t.name !== "explain_ghost"
			}
		})) });
		case "tools/call": {
			const p = req.params ?? {};
			return ok(await callTool(String(p.name ?? ""), p.arguments ?? {}, deps));
		}
		default: return isNotification ? null : {
			jsonrpc: "2.0",
			id,
			error: {
				code: -32601,
				message: "Method not found"
			}
		};
	}
}
// packages/mcp/src/main.ts
const svc = createRecordsService({
	clock: realClock,
	http: fetchHttpClient({ userAgent: USER_AGENT }),
	logger: silentLogger,
	cache: new MemoryCache(realClock)
});
const rl = createInterface({
	input: process.stdin,
	crlfDelay: Infinity
});
let queue = Promise.resolve();
rl.on("line", (line) => {
	if (!line.trim()) return;
	queue = queue.then(async () => {
		const reply = await handleMessage(line, { svc });
		if (reply) process.stdout.write(JSON.stringify(reply) + "\n");
	});
});
rl.on("close", () => {
	queue.then(() => process.exit(0));
});
export {};
