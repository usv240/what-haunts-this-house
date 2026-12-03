// Server version only (Amplify Hosting). Left out of the static export by pageExtensions.
import { handleRecordsRoute } from '@what-haunts/records';
import { server, toPlainRequest, toResponse } from '../../../src/server.ts';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request): Promise<Response> {
  const s = server();
  return toResponse(await handleRecordsRoute(s.svc, s.limits, await toPlainRequest(request)));
}

export async function GET(request: Request): Promise<Response> {
  const s = server();
  return toResponse(await handleRecordsRoute(s.svc, s.limits, await toPlainRequest(request)));
}