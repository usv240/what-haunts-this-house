// MCP over stdio: JSON-RPC 2.0, one JSON object per line (spec 05 design section 4). No dependency.
import { callTool, TOOLS, type ToolDeps } from './tools.ts';

export const PROTOCOL_VERSION = '2025-06-18';
export const SERVER_INFO = { name: 'haunted-records', version: '0.1.0' } as const;

export const INSTRUCTIONS =
  'Read-only, count-only tools over the public records What Haunts This House reads for a US address. ' +
  'Answers hold ghost names, scope words, counts and source names, never an address, a ZIP code with a date, coordinates, a tract id or a Locid. ' +
  'Write about the records calmly, with the scope word each tool gives ("this census tract", "this parish", "in this ZIP code"), and never call a place safe.';

type Id = string | number | null;
interface Request {
  jsonrpc?: string;
  id?: Id;
  method?: unknown;
  params?: unknown;
}

export type Reply = { jsonrpc: '2.0'; id: Id; result: unknown } | { jsonrpc: '2.0'; id: Id; error: { code: number; message: string } };

/** One message in, at most one reply out. Notifications get no reply. */
export async function handleMessage(line: string, deps: ToolDeps): Promise<Reply | null> {
  let req: Request;
  try {
    req = JSON.parse(line) as Request;
  } catch {
    return { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } };
  }
  if (typeof req !== 'object' || req === null || typeof req.method !== 'string') {
    return { jsonrpc: '2.0', id: req?.id ?? null, error: { code: -32600, message: 'Invalid request' } };
  }
  const isNotification = req.id === undefined;
  const id: Id = req.id ?? null;
  const ok = (result: unknown): Reply | null => (isNotification ? null : { jsonrpc: '2.0', id, result });
  switch (req.method) {
    case 'initialize':
      return ok({ protocolVersion: PROTOCOL_VERSION, capabilities: { tools: { listChanged: false } }, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS });
    case 'notifications/initialized':
    case 'notifications/cancelled':
      return null;
    case 'ping':
      return ok({});
    case 'tools/list':
      return ok({ tools: TOOLS.map((t) => ({ ...t, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: t.name !== 'explain_ghost' } })) });
    case 'tools/call': {
      const p = (req.params ?? {}) as { name?: unknown; arguments?: unknown };
      const result = await callTool(String(p.name ?? ''), p.arguments ?? {}, deps);
      return ok(result);
    }
    default:
      return isNotification ? null : { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } };
  }
}
