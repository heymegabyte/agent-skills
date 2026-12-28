import { appendFileSync } from 'node:fs';
import { serializeTelemetry, type ExecutionEnvelope } from './control-plane-contracts.ts';

export interface TraceHop { component: 'paperclip-sync' | 'openclaw' | 'provider-launcher' | 'source-evidence' | 'deployment'; at: string; status: string; evidenceRef?: string }
export interface ControlPlaneTrace { envelope: ExecutionEnvelope; hops: TraceHop[] }
export interface OtelSpan { traceId: string; spanId: string; name: string; startTime: string; attributes: Record<string, string | number | boolean> }

export function appendTraceHop(trace: ControlPlaneTrace, hop: TraceHop): ControlPlaneTrace {
  return { envelope: trace.envelope, hops: [...trace.hops, hop] };
}

export function toOtelSpans(trace: ControlPlaneTrace): OtelSpan[] {
  return trace.hops.map((hop, index) => ({
    traceId: trace.envelope.trace.traceId,
    spanId: `${trace.envelope.trace.spanId.slice(0, 12)}${index.toString(16).padStart(4, '0')}`,
    name: `control-plane.${hop.component}`,
    startTime: hop.at,
    attributes: serializeTelemetry({ envelope: trace.envelope, status: hop.status, component: hop.component }) as Record<string, string | number | boolean>,
  }));
}

export async function exportWithFallback(spans: OtelSpan[], exporter: (spans: OtelSpan[], signal: AbortSignal) => Promise<void>, fallbackPath: string, timeoutMs = 1_000): Promise<'exported' | 'spooled'> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await exporter(spans, controller.signal);
    return 'exported';
  } catch {
    appendFileSync(fallbackPath, `${JSON.stringify({ schemaVersion: '1.0.0', spans })}\n`, { mode: 0o600 });
    return 'spooled';
  } finally { clearTimeout(timer); }
}

export function validateTrace(trace: ControlPlaneTrace): string[] {
  const errors: string[] = [];
  if (!/^[a-f0-9]{32}$/.test(trace.envelope.trace.traceId)) errors.push('invalid traceId');
  if (!/^[a-f0-9]{16}$/.test(trace.envelope.trace.spanId)) errors.push('invalid spanId');
  const serialized = JSON.stringify(trace);
  if (/(authorization|cookie|password|client_secret|api[_-]?key|rawPrompt|toolArguments)/i.test(serialized)) errors.push('sensitive field present');
  for (const hop of trace.hops) if (!Number.isFinite(Date.parse(hop.at))) errors.push(`invalid timestamp:${hop.component}`);
  return errors;
}
