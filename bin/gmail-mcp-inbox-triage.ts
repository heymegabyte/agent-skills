#!/usr/bin/env -S node --experimental-strip-types
/**
 * Preview the first inbox page without changing any labels. Review the thread in Gmail.
 * To apply one reviewed action, supply --apply archive|trash THREAD_ID HISTORY_ID.
 */
import { isCliEntrypoint } from './cli-entrypoint.ts';
import { gmailClient, object } from './lib/gmail-mcp.ts';

type Call = ReturnType<typeof gmailClient>;
const validId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-zA-Z0-9_-]{1,200}$/.test(value);
const revision = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{1,32}$/.test(value);

function payload(reply: Awaited<ReturnType<Call>>) {
  const parsed: unknown = reply.structuredContent ?? JSON.parse(reply.content[0]!.text);
  if (!object(parsed) || 'error' in parsed || parsed.success === false || parsed.ok === false) {
    throw new Error('Invalid Gmail result.');
  }
  return parsed;
}

async function preview(call: Call) {
  const page = payload(await call('search_threads', { query: 'in:inbox', pageSize: 50 }));
  if (!Array.isArray(page.threads) || page.threads.length > 50) throw new Error('Invalid inbox page.');
  const seen = new Set<string>();
  const threads = [];
  for (const item of page.threads) {
    if (!object(item) || !validId(item.id) || seen.has(item.id)) throw new Error('Invalid inbox thread.');
    seen.add(item.id);
    const historyId = revision(item.historyId) ? item.historyId : (await inspect(call, item.id)).historyId;
    threads.push({ id: item.id, historyId, reviewRequired: true });
  }
  return { mode: 'preview', scannedThreads: threads.length, hasMore: Boolean(page.nextPageToken), threads };
}

async function inspect(call: Call, threadId: string) {
  const thread = payload(await call('get_thread', { threadId, messageFormat: 'MINIMAL' }));
  if (thread.id !== threadId || !revision(thread.historyId) ||
      !Array.isArray(thread.messages) || !thread.messages.length) throw new Error('Thread unavailable.');
  const messages = new Map<string, Set<string>>();
  for (const message of thread.messages) {
    if (!object(message) || !validId(message.id) || messages.has(message.id) ||
        !Array.isArray(message.labelIds) || !message.labelIds.every(label => typeof label === 'string')) {
      throw new Error('Invalid thread message.');
    }
    messages.set(message.id, new Set(message.labelIds));
  }
  return { messages, historyId: thread.historyId };
}

async function main(args: string[]) {
  if (!args.length || (args.length === 1 && args[0] === '--preview')) return preview(gmailClient());
  const [flag, action, threadId, historyId] = args;
  if (args.length !== 4 || flag !== '--apply' || !['archive', 'trash'].includes(action!) ||
      !validId(threadId) || !revision(historyId)) throw new Error('Invalid selection.');
  const call = gmailClient();
  const before = await inspect(call, threadId);
  const labels = [...before.messages.values()];
  if (before.historyId !== historyId || !labels.some(set => set.has('INBOX')) ||
      labels.some(set => set.has('TRASH') || set.has('DRAFT'))) throw new Error('Refresh the selection.');
  if (action === 'archive') await call('unlabel_thread', { threadId, labelIds: ['INBOX'] });
  else await call('trash_thread', { threadId });
  const after = await inspect(call, threadId);
  if (after.messages.size !== before.messages.size) throw new Error('Thread changed.');
  for (const [id, prior] of before.messages) {
    const current = after.messages.get(id);
    if (!current || current.has('INBOX') || current.has('TRASH') !== (action === 'trash') ||
        (action === 'archive' && current.has('UNREAD') !== prior.has('UNREAD'))) {
      throw new Error('Unverified label change.');
    }
  }
  return { threadId, action, verified: true };
}

if (isCliEntrypoint(import.meta.url)) {
  main(process.argv.slice(2)).then(result => console.log(JSON.stringify(result))).catch(() => {
    console.error('Gmail triage unverified. Check credentials and current thread state before retrying.');
    process.exitCode = 1;
  });
}
