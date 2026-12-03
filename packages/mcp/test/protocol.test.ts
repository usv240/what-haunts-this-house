// Spec 05 task 3.1: MCP over stdio, JSON-RPC 2.0 (05:2.1, 05:2.2).
import { describe, expect, it } from 'vitest';
import type { RecordsService } from '@what-haunts/records';
import { handleMessage, PROTOCOL_VERSION } from '../src/protocol.ts';

const svc: RecordsService = {
  lookup: async () => {
    throw new Error('no call expected');
  },
  claims: async () => {
    throw new Error('no call expected');
  },
};
const send = (o: unknown) => handleMessage(JSON.stringify(o), { svc });

describe('MCP protocol', () => {
  it('05:2.1 initialize answers with the protocol version, the tools capability and the server name', async () => {
    const r = await send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: 't', version: '1' } } });
    expect(r).toMatchObject({ jsonrpc: '2.0', id: 1, result: { protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'haunted-records' } } });
    expect(await send({ jsonrpc: '2.0', method: 'notifications/initialized' })).toBeNull();
    expect(await send({ jsonrpc: '2.0', id: 2, method: 'ping' })).toEqual({ jsonrpc: '2.0', id: 2, result: {} });
  });

  it('05:2.2 tools/list gives three read-only tools, each closed to extra arguments', async () => {
    const r = (await send({ jsonrpc: '2.0', id: 3, method: 'tools/list' })) as { result: { tools: Array<{ name: string; inputSchema: { additionalProperties: boolean }; annotations: { readOnlyHint: boolean; destructiveHint: boolean } }> } };
    expect(r.result.tools.map((t) => t.name)).toEqual(['records_for_address', 'claims_count', 'explain_ghost']);
    for (const t of r.result.tools) {
      expect(t.inputSchema.additionalProperties).toBe(false);
      expect(t.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
    }
  });

  it('05:2.2 tools/call runs a tool; an unknown method and bad JSON get JSON-RPC errors', async () => {
    const r = (await send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'explain_ghost', arguments: { ghost: 'The Cellar Breath' } } })) as { result: { content: Array<{ text: string }> } };
    expect(JSON.parse(r.result.content[0]!.text).name).toBe('The Cellar Breath');
    expect(await send({ jsonrpc: '2.0', id: 5, method: 'resources/write' })).toEqual({ jsonrpc: '2.0', id: 5, error: { code: -32601, message: 'Method not found' } });
    expect(await handleMessage('{not json', { svc })).toEqual({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  });
});
