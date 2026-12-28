import { spawn } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const files = {
  wikiPath: ['PAPERCLIP-BACKLOG.md', '# Paperclip'],
  telemetryWikiPath: ['TELEMETRY-8-PILLAR.md', '# Sovereign 8-Pillar Telemetry'],
  themeToolsWikiPath: ['THEME-TOOLS-28-PACKAGES.md', '# @theme.tools'],
};
const version = '2025-11-25';
const server = 'paperclip-control-plane-mcp';
function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function snapshot(file: string) {
  const info = lstatSync(file, { bigint: true, throwIfNoEntry: false });
  if (!info) return undefined;
  if (!info.isFile()) throw Error('Unexpected wiki destination');
  return [info.ino, info.mtimeNs, info.ctimeNs, info.size].join('/');
}

// One child and one tool invocation. An ambiguous close may follow partial writes.
export async function syncWiki(runner: string, home: string, timeoutMs = 30000): Promise<string> {
  const targets = Object.entries(files).map(([key, [name, heading]]) => {
    const file = join(home, '.openclaw', 'wiki', name);
    return { key, file, heading, before: snapshot(file) };
  });
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [runner, server], {
      stdio: ['pipe', 'pipe', 'ignore'],
      env: { ...process.env, HOME: home },
    });
    let pending = '',
      bytes = 0,
      stage = 1,
      failed = false;
    let verifyFiles: (() => boolean) | undefined;
    const responses: string[] = [];
    const abort = () => {
      if (failed) return;
      failed = true;
      child.stdin.destroy();
      child.kill('SIGKILL');
    };
    const timer = setTimeout(abort, timeoutMs);
    child.on('error', abort);
    child.stdin.on('error', abort);
    child.stdout.on('error', abort);
    const send = (method: string, params: object, id?: number) =>
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    const consume = (line: string) => {
      const msg: unknown = JSON.parse(line);
      if (!object(msg) || msg.jsonrpc !== '2.0' || 'error' in msg) return abort();
      if (
        !('id' in msg) &&
        typeof msg.method === 'string' &&
        msg.method.startsWith('notifications/') &&
        !('result' in msg)
      )
        return;
      if (msg.id !== stage || 'method' in msg || !object(msg.result)) return abort();
      const result = msg.result;
      if (stage === 1) {
        if (
          result.protocolVersion !== version ||
          !object(result.capabilities) ||
          !object(result.capabilities.tools) ||
          !object(result.serverInfo) ||
          result.serverInfo.name !== server ||
          typeof result.serverInfo.version !== 'string'
        )
          return abort();
        stage = 2;
        send('notifications/initialized', {});
        send('tools/call', { name: 'paperclip_memory_wiki_sync', arguments: {} }, 2);
      } else if (stage === 2) {
        if (
          ('isError' in result && result.isError !== false) ||
          !Array.isArray(result.content) ||
          result.content.length !== 1
        )
          return abort();
        const block: unknown = result.content[0];
        if (!object(block) || block.type !== 'text' || typeof block.text !== 'string')
          return abort();
        const receipt: unknown = JSON.parse(block.text);
        if (
          !object(receipt) ||
          receipt.ok !== true ||
          typeof receipt.issuesSynced !== 'number' ||
          !Number.isInteger(receipt.issuesSynced) ||
          receipt.issuesSynced < 0 ||
          receipt.issuesSynced > 50
        )
          return abort();
        verifyFiles = () => {
          for (const { file, key, heading, before } of targets) {
            if (receipt[key] !== file || snapshot(file) === before) return false;
            const body = readFileSync(file, 'utf8');
            if (!body.startsWith(heading) || !body.includes('\n')) return false;
            if (
              key === 'wikiPath' &&
              (!body.includes('## Active Paperclip Engineering Backlog') ||
                (body.match(/^- \*\*\[\[/gm) ?? []).length !== receipt.issuesSynced)
            )
              return false;
          }
          return true;
        };
        stage = 3;
        child.stdin.end();
      } else return abort();
      responses.push(JSON.stringify(msg));
    };
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      bytes += Buffer.byteLength(chunk);
      if (bytes > 1048576) return abort();
      pending += chunk;
      try {
        let index;
        while (!failed && (index = pending.indexOf('\n')) >= 0) {
          const line = pending.slice(0, index);
          pending = pending.slice(index + 1);
          consume(line);
        }
      } catch {
        abort();
      }
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      try {
        if (!failed && code === 0 && stage === 3 && !pending && verifyFiles?.()) {
          resolve(responses.join('\n') + '\n');
          return;
        }
      } catch {
        // Files may have disappeared between receipt and process shutdown.
      }
      reject(Error('Wiki delivery unverified'));
    });
    send(
      'initialize',
      {
        protocolVersion: version,
        capabilities: {},
        clientInfo: { name: 'fleet-control', version: '1.0.0' },
      },
      1,
    );
  });
}
