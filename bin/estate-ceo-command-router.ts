#!/usr/bin/env -S node --experimental-strip-types
// Classify executive requests. Only the native Paperclip host can dispatch or complete them.
import { randomUUID } from "node:crypto";

export type CeoPromptArchetype =
  | "blog_publishing"
  | "theme_tools_convergence"
  | "finops_quota_sitrep"
  | "security_seo_a11y_audit"
  | "openspec_architecture_roadmap"
  | "general_executive_directive";

export interface CeoSpecialistTurn {
  agentName: string;
  body: string;
}

export interface CeoCommandRouterReceipt {
  ok: boolean;
  traceId: string;
  timestamp: string;
  surface: string;
  issueId: string | null;
  archetype: CeoPromptArchetype;
  durationMs: number;
  ceoReplyBody: string;
  specialistTurns: CeoSpecialistTurn[];
  auditLogPath: string;
}

export function classifyCeoPrompt(rawPrompt: string): CeoPromptArchetype {
  const text = rawPrompt.trim();
  if (
    /\b(theme\.tools|sharable|shareable|shared\s+logic|thin-shell)\b/i.test(text) &&
    !/\b(blog|blogs|article|articles|post|posts|editorial|platejs)\b/i.test(text)
  ) {
    return "theme_tools_convergence";
  }
  if (
    /\b(blog|blogs|article|articles|post|posts|editorial|platejs)\b/i.test(text) &&
    /\b(release|schedule|publish|publishing|write|writing|author|make|create|generate|update|refresh|put|ship|ensure|want|need|every|everywhere|all|each|across|property|properties|project|projects|site|sites|website|websites|domain|domains|portfolio|estate|repo|repos|blog|blogs|url|urls)\b/i.test(text)
  ) {
    return "blog_publishing";
  }
  if (
    /\b(token|tokens|credit|credits|cost|costs|budget|finops|quota|quotas|wallet|wallets|spend|billing|arbitrage|deepseek|ollama)\b/i.test(
      text,
    )
  ) {
    return "finops_quota_sitrep";
  }
  if (
    /\b(security|appsec|vuln|vulnerabilities|sentry|error|errors|console|seo|json-ld|llms\.txt|a11y|accessibility|wcag|audit|sweep|health)\b/i.test(
      text,
    )
  ) {
    return "security_seo_a11y_audit";
  }
  if (
    /\b(openspec|proposal\.md|design\.md|tasks\.md|architecture|roadmap|recommend|recommendations|boost|scale|scaling|layer|layers)\b/i.test(
      text,
    )
  ) {
    return "openspec_architecture_roadmap";
  }
  return "general_executive_directive";
}

export async function executeCeoCommandRouter(options: {
  prompt: string;
  surface?: string;
  issueId?: string | null;
}): Promise<CeoCommandRouterReceipt> {
  const startedAt = performance.now();
  const archetype = classifyCeoPrompt(options.prompt);
  // Existing callers use ok plus a reply or turns as permission to post a completion.
  return {
    ok: false,
    traceId: randomUUID(),
    timestamp: new Date().toISOString(),
    surface: options.surface ?? "agent_chat",
    issueId: options.issueId || null,
    archetype,
    durationMs: Math.round(performance.now() - startedAt),
    ceoReplyBody: "",
    specialistTurns: [],
    auditLogPath: "",
  };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  let prompt = "";
  let surface = "agent_chat";
  let issueId: string | null = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--prompt" && i + 1 < args.length) {
      prompt = args[++i];
    } else if (args[i] === "--surface" && i + 1 < args.length) {
      surface = args[++i];
    } else if (args[i] === "--issue-id" && i + 1 < args.length) {
      issueId = args[++i];
    }
  }
  const receipt = await executeCeoCommandRouter({ prompt, surface, issueId });
  console.log(JSON.stringify(receipt));
}
