// The haunted-records MCP server, over stdio (spec 05 requirement 2).
// Writes nothing to disk. An address lives only in the records service's memory cache, which ends with the process.
import { createInterface } from 'node:readline';
import { createRecordsService, fetchHttpClient, MemoryCache, realClock, silentLogger, USER_AGENT } from '../../records/src/index.ts';
import { handleMessage } from './protocol.ts';

const svc = createRecordsService({
  clock: realClock,
  http: fetchHttpClient({ userAgent: USER_AGENT }),
  logger: silentLogger,
  cache: new MemoryCache(realClock),
});

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
let queue: Promise<void> = Promise.resolve();
rl.on('line', (line) => {
  if (!line.trim()) return;
  // Replies go out in the order the requests came in.
  queue = queue.then(async () => {
    const reply = await handleMessage(line, { svc });
    if (reply) process.stdout.write(JSON.stringify(reply) + '\n');
  });
});
rl.on('close', () => {
  void queue.then(() => process.exit(0));
});
