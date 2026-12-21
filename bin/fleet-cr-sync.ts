#!/usr/bin/env -S node --experimental-strip-types
/** Synchronize managed fleet configuration. Preview local changes with --dry-run. */
import type { ParseError } from 'jsonc-parser';
import { createRequire, stripTypeScriptTypes } from 'node:module';
import { isCliEntrypoint } from './cli-entrypoint.ts';
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flushAndArchiveTelemetrySpools } from './lib/sovereign-8-pillar-agent-telemetry.ts';

function reconcile(
  dryRun: boolean,
  failures: Set<string>,
  changesByStage: Record<string, number>,
  aliases: Set<string>,
): number {
  const require = createRequire(import.meta.url);
  function objectSettings(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error('Expected settings object');
    return value as Record<string, unknown>;
  }
  function readText(path: string): string {
    return new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path));
  }
  let changes = 0;
  let stage = 'router';
  function recordChange() {
    changes++;
    changesByStage[stage] = (changesByStage[stage] ?? 0) + 1;
  }
  function save(
    path: string,
    data: string | Uint8Array,
    options: Parameters<typeof writeFileSync>[2],
  ) {
    if (existsSync(path) && readFileSync(path).equals(Buffer.from(data))) return;
    if (!dryRun) writeFileSync(path, data, options);
    recordChange();
  }

  const home = homedir();
  const skillsRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
  const crHome = join(home, '.claw-router');
  const crConfigPath = join(crHome, 'config.json');
  const crToolDirCandidates = [
    join(home, 'ai', 'tools', 'claw-router'),
    join(home, '.local', 'share', 'claw-router'),
  ];
  const crToolDir = crToolDirCandidates.find((d) => existsSync(d)) ?? crToolDirCandidates[0]!;

  const EMAIL_TO_ALIAS: Record<string, string> = {
    'brian@megabyte.space': 'claude-1',
    'hey@megabyte.space': 'claude-2',
    'blzalewski@gmail.com': 'claude-3',
  };

  // Expire only known elapsed cooldowns. Other processes own temporary files.
  if (existsSync(crHome)) {
    const cbPath = join(crHome, 'circuit-breaker.json');
    if (existsSync(cbPath)) {
      try {
        const parsed = JSON.parse(readText(cbPath)) as {
          accounts?: Record<string, { cooldownUntilMs?: number }>;
        };
        objectSettings(parsed);
        if (parsed.accounts !== undefined) {
          objectSettings(parsed.accounts);
          const now = Date.now();
          const active: Record<string, unknown> = Object.create(null);
          let changed = false;
          for (const [k, v] of Object.entries(parsed.accounts)) {
            if (v && typeof v.cooldownUntilMs === 'number' && v.cooldownUntilMs <= now) {
              changed = true;
            } else {
              active[k] = v;
            }
          }
          if (changed) {
            save(cbPath, JSON.stringify({ ...parsed, accounts: active }, null, 2) + '\n', 'utf8');
          }
        }
      } catch {
        failures.add('cooldowns');
      }
    }
  }

  // 2. Install providers/gemini.sh & providers/opencode.sh in claw-router and patch cr alias resolution
  if (existsSync(crToolDir)) {
    const providersDir = join(crToolDir, 'providers');
    if (!dryRun) mkdirSync(providersDir, { recursive: true });

    const geminiProviderSh = `#!/usr/bin/env bash
# Gemini / Antigravity provider adapter for Claw Router (cr).
cr_find_gemini() {
  local d IFS=:
  for d in "$HOME/.local/bin" $PATH; do
    if [[ -f "$d/agy" && -x "$d/agy" ]]; then printf '%s' "$d/agy"; return 0; fi
    if [[ -f "$d/gemini" && -x "$d/gemini" ]]; then printf '%s' "$d/gemini"; return 0; fi
  done
  return 1
}

cr_gemini_prepare_env() {
  unset OPENAI_API_KEY ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN CLAUDE_CODE_OAUTH_TOKEN
}
`;
    save(join(providersDir, 'gemini.sh'), geminiProviderSh, { encoding: 'utf8', mode: 0o755 });

    const opencodeProviderSh = `#!/usr/bin/env bash
# OpenCode (DeepSeek + LiteLLM + Ollama) provider adapter for Claw Router (cr).
cr_find_opencode() {
  if [[ -f "$HOME/ai/repos/agent-skills/bin/opencode-deepseek.sh" && -x "$HOME/ai/repos/agent-skills/bin/opencode-deepseek.sh" ]]; then
    printf '%s' "$HOME/ai/repos/agent-skills/bin/opencode-deepseek.sh"
    return 0
  fi
  if [[ -f "$HOME/.agentskills/bin/opencode-deepseek.sh" && -x "$HOME/.agentskills/bin/opencode-deepseek.sh" ]]; then
    printf '%s' "$HOME/.agentskills/bin/opencode-deepseek.sh"
    return 0
  fi
  command -v opencode 2>/dev/null && return 0
  return 1
}
`;
    save(join(providersDir, 'opencode.sh'), opencodeProviderSh, {
      encoding: 'utf8',
      mode: 0o755,
    });

    const crBinPath = join(crToolDir, 'cr');
    if (existsSync(crBinPath)) {
      let crSrc = readText(crBinPath);
      let crChanged = false;

      if (!crSrc.includes('providers/gemini.sh')) {
        crSrc = crSrc.replace(
          'source "${CR_DIR}/providers/codex.sh"',
          'source "${CR_DIR}/providers/codex.sh"\n[[ -f "${CR_DIR}/providers/gemini.sh" ]] && source "${CR_DIR}/providers/gemini.sh"\n[[ -f "${CR_DIR}/providers/opencode.sh" ]] && source "${CR_DIR}/providers/opencode.sh"',
        );
        crChanged = true;
      }

      const oldBuildExec = `  if [[ "\${CR_PROVIDER:-claude}" == "codex" ]]; then
    local codex; codex="$(cr_find_codex)" || cr_die "could not find 'codex' on PATH"
    CR_EXEC=("$codex")
    return 0
  fi`;
      const newBuildExec = `  if [[ "\${CR_PROVIDER:-claude}" == "codex" ]]; then
    local codex; codex="$(cr_find_codex)" || cr_die "could not find 'codex' on PATH"
    CR_EXEC=("$codex")
    return 0
  fi
  if [[ "\${CR_PROVIDER:-claude}" == "gemini" ]]; then
    local gemini_bin; gemini_bin="$(cr_find_gemini)" || cr_die "could not find 'agy' or 'gemini' on PATH"
    CR_EXEC=("$gemini_bin")
    return 0
  fi
  if [[ "\${CR_PROVIDER:-claude}" == "opencode" ]]; then
    local oc_bin; oc_bin="$(cr_find_opencode)" || cr_die "could not find 'opencode-deepseek.sh' or 'opencode' on PATH"
    CR_EXEC=("$oc_bin")
    return 0
  fi`;
      if (crSrc.includes(oldBuildExec) && !crSrc.includes('CR_PROVIDER:-claude}" == "gemini"')) {
        crSrc = crSrc.replace(oldBuildExec, newBuildExec);
        crChanged = true;
      }

      // Map canonical aliases claude-1/2/3, codex, gemini, opencode before account lookup
      const aliasNormalizer = `
cr_normalize_account_alias() {
  case "$1" in
    claude-1) printf 'brian@megabyte.space' ;;
    claude-2) printf 'hey@megabyte.space' ;;
    claude-3) printf 'blzalewski@gmail.com' ;;
    codex|codex-1) printf 'codex-primary' ;;
    gemini|gemini-1) printf 'gemini-primary' ;;
    opencode|opencode-1) printf 'opencode-primary' ;;
    *) printf '%s' "$1" ;;
  esac
}
`;
      const commonShPath = join(crToolDir, 'lib', 'common.sh');
      if (existsSync(commonShPath)) {
        let cSrc = readText(commonShPath);
        if (!cSrc.includes('cr_normalize_account_alias()')) {
          cSrc += '\n' + aliasNormalizer;
        }
        cSrc = cSrc.replace(
          /cr_account_exists\(\) \{\n\s*cr_config_read \| jq -e --arg n "\$1" '\.accounts \| any\(\.name==\$n\)' >\/dev\/null 2>&1\n\}/,
          `cr_account_exists() {\n  local n; n="$(cr_normalize_account_alias "$1")"\n  cr_config_read | jq -e --arg n "$n" '.accounts | any(.name==$n or .alias==$n)' >/dev/null 2>&1\n}`,
        );
        cSrc = cSrc.replace(
          /cr_account_provider\(\) \{\n\s*cr_config_read \| jq -r --arg n "\$1" '\n\s*\.accounts\[\] \| select\(\.name==\$n\) \| \(\.provider \/\/ "claude"\)'\n\}/,
          `cr_account_provider() {\n  local n; n="$(cr_normalize_account_alias "$1")"\n  cr_config_read | jq -r --arg n "$n" '\n    .accounts[] | select(.name==$n or .alias==$n) | (.provider // "claude")'\n}`,
        );
        save(commonShPath, cSrc, 'utf8');
      }
      if (!crSrc.includes('cr_normalize_account_alias()')) {
        crSrc = crSrc.replace(
          'cr_launch() {',
          `${aliasNormalizer}\ncr_launch() {\n  if [[ -n "\${1:-}" ]]; then\n    case "$1" in\n      codex|codex-1|codex-primary) CR_PROVIDER="codex" ;;\n      gemini|gemini-1|gemini-primary) CR_PROVIDER="gemini" ;;\n      opencode|opencode-1|opencode-primary) CR_PROVIDER="opencode" ;;\n    esac\n    set -- "$(cr_normalize_account_alias "$1")" "\${@:2}"\n  fi`,
        );
        crChanged = true;
      }
      if (!crSrc.includes('forced="$(cr_normalize_account_alias "$forced")"')) {
        crSrc = crSrc.replace(
          '  if [[ -n "$forced" ]]; then\n    cr_ensure_home\n    cr_account_exists "$forced"',
          '  if [[ -n "$forced" ]]; then\n    cr_ensure_home\n    forced="$(cr_normalize_account_alias "$forced")"\n    cr_account_exists "$forced"',
        );
        crChanged = true;
      }
      if (crSrc.includes('  cr_mark_used "$account"')) {
        crSrc = crSrc.replace(
          '  cr_mark_used "$account"',
          '  [[ -n "${CR_NO_AUTO_REFRESH:-}" ]] || cr_mark_used "$account"',
        );
        crChanged = true;
      }

      if (crChanged) {
        save(crBinPath, crSrc, { encoding: 'utf8', mode: 0o755 });
      }
    }
  }

  // 3. Preserve enrolled accounts, observed usage and configured rotation.
  if (existsSync(crConfigPath)) {
    const cfg = JSON.parse(readText(crConfigPath)) as {
      selection?: string;
      accounts?: Array<Record<string, unknown>>;
      providers?: Record<string, unknown>;
      exhaustedAtPct?: number;
      usageTtlSeconds?: number;
    };
    if (
      !cfg ||
      typeof cfg !== 'object' ||
      Array.isArray(cfg) ||
      (cfg.accounts !== undefined && !Array.isArray(cfg.accounts))
    )
      throw new Error('Invalid router settings');
    if (cfg.providers !== undefined) objectSettings(cfg.providers);
    const accounts = cfg.accounts ?? [];

    for (const acc of accounts) {
      objectSettings(acc);
      const provider = String(acc.provider ?? 'claude');
      const email = String(acc.email ?? acc.name ?? '');
      if (provider === 'codex' || acc.name === 'codex-primary') {
        acc.alias = 'codex';
      } else if (provider === 'gemini' || acc.name === 'gemini-primary') {
        acc.alias = 'gemini';
      } else if (provider === 'opencode' || acc.name === 'opencode-primary') {
        acc.alias = 'opencode';
      } else if (provider === 'claude' && Object.hasOwn(EMAIL_TO_ALIAS, email)) {
        acc.alias = EMAIL_TO_ALIAS[email];
      }
    }
    // Usage windows and account enrollment are observations owned by the router.
    for (const account of accounts) {
      if (
        typeof account.alias === 'string' &&
        /^(claude-[1-3]|codex|gemini|opencode)$/.test(account.alias)
      )
        aliases.add(account.alias);
    }
    cfg.accounts = accounts;
    cfg.providers = {
      codex: { selection: 'usage-aware', rotation: { cursor: 0 } },
      gemini: { selection: 'usage-aware', rotation: { cursor: 0 } },
      opencode: { selection: 'usage-aware', rotation: { cursor: 0 } },
      ...(cfg.providers ?? {}),
    };
    save(crConfigPath, JSON.stringify(cfg, null, 2), 'utf8');
    if ((lstatSync(crConfigPath).mode & 0o777) !== 0o600) {
      if (!dryRun) chmodSync(crConfigPath, 0o600);
      recordChange();
    }
  }

  stage = 'fleet-mcp';
  // 4. Write fast local stdio ~/.openclaw/fleet-mcp-config.json for Claude Code (--strict-mcp-config --mcp-config)
  const openclawDir = join(home, '.openclaw');
  if (existsSync(openclawDir)) {
    const runnerPath = existsSync(
      '/home/professormanhattan/ai/repos/agent-skills/mcp-servers/paperclip-mcp-stdio-runner.mjs',
    )
      ? '/home/professormanhattan/ai/repos/agent-skills/mcp-servers/paperclip-mcp-stdio-runner.mjs'
      : join(home, '.agentskills', 'mcp-servers', 'paperclip-mcp-stdio-runner.mjs');
    const nodeBin = process.execPath;

    const fleetMcpConfig = {
      mcpServers: {
        'skills-gateway': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'skills-gateway-mcp'],
        },
        'cloudflare-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'cloudflare-mcp'],
        },
        'sentry-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'sentry-mcp'],
        },
        'github-hardened-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'github-hardened-mcp'],
        },
        'gmail-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'gmail-mcp'],
        },
        'paperclip-control-plane': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'paperclip-control-plane-mcp'],
        },
        'langfuse-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'langfuse-mcp'],
        },
        'posthog-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'posthog-mcp'],
        },
        'ga4-gtm-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'ga4-gtm-mcp'],
        },
        'theme-tools-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'theme-tools-mcp'],
        },
        'voicekit-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'voicekit-mcp'],
        },
        'cua-driver': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'cua-driver'],
        },
        'stripe-hardened-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'stripe-hardened-mcp'],
        },
        'supabase-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'supabase-mcp'],
        },
        'supermemory-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'supermemory-mcp'],
        },
        'composio-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'composio-mcp'],
        },
        'mem0-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'mem0-mcp'],
        },
        'shopify-mcp': {
          type: 'stdio',
          command: nodeBin,
          args: [runnerPath, 'shopify-mcp'],
        },
      },
    };
    save(
      join(openclawDir, 'fleet-mcp-config.json'),
      JSON.stringify(fleetMcpConfig, null, 2),
      'utf8',
    );
  }

  stage = 'claude';
  // 4b. Enrich Claude Code settings.json across ~/.claude and all 3 Claw Router accounts
  const claudeSettingDirs = [
    join(home, '.claude'),
    join(crHome, 'accounts', 'brian@megabyte.space'),
    join(crHome, 'accounts', 'hey@megabyte.space'),
    join(crHome, 'accounts', 'blzalewski@gmail.com'),
  ];
  for (const cDir of claudeSettingDirs) {
    const sPath = join(cDir, 'settings.json');
    if (!existsSync(cDir)) continue;
    try {
      const cur = existsSync(sPath) ? objectSettings(JSON.parse(readText(sPath))) : {};
      const nextSettings = {
        autoUpdatesChannel: 'latest',
        theme: 'dark',
        includeCoAuthoredBy: false,
        ...cur,
        env: {
          CLAUDE_CODE_MAX_OUTPUT_TOKENS: '32000',
          BASH_DEFAULT_TIMEOUT_MS: '300000',
          BASH_MAX_TIMEOUT_MS: '900000',
          MCP_TIMEOUT: '15000',
          MCP_TOOL_TIMEOUT: '120000',
          CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: '80',
          DISABLE_NON_ESSENTIAL_MODEL_CALLS: '1',
          ...(cur.env === undefined ? {} : objectSettings(cur.env)),
        },
      };
      save(sPath, JSON.stringify(nextSettings, null, 2) + '\n', 'utf8');
    } catch {
      failures.add('claude-settings');
    }
  }

  stage = 'opencode';
  // Add absent managed servers without modifying existing entries or permissions.
  const servers = [
    'voicekit-mcp',
    'paperclip-control-plane-mcp',
    'langfuse-mcp',
    'theme-tools-mcp',
    'cloudflare-mcp',
  ];
  const runnerPath = join(skillsRoot, 'mcp-servers', 'paperclip-mcp-stdio-runner.mjs');
  const opencodeConfigPath = join(home, '.config', 'opencode', 'opencode.jsonc');
  if (existsSync(opencodeConfigPath)) {
    try {
      const jsonc: typeof import('jsonc-parser') = require('jsonc-parser');
      let text = readText(opencodeConfigPath);
      const errors: ParseError[] = [];
      const parse = () => {
        const result: unknown = jsonc.parse(text, errors, { allowTrailingComma: true });
        if (errors.length || !result || typeof result !== 'object' || Array.isArray(result))
          throw new Error('Invalid settings');
        const mcp = 'mcp' in result ? result.mcp : {};
        if (!mcp || typeof mcp !== 'object' || Array.isArray(mcp))
          throw new Error('Invalid servers');
        return mcp;
      };
      const current = parse();
      for (const srv of servers) {
        if (Object.hasOwn(current, srv)) continue;
        const value = {
          type: 'local',
          command: [process.execPath, runnerPath, srv],
          enabled: true,
        };
        text = jsonc.applyEdits(text, jsonc.modify(text, ['mcp', srv], value, {}));
      }
      const finalServers = parse();
      if (!servers.every((srv) => Object.hasOwn(finalServers, srv)))
        throw new Error('Missing servers');
      save(opencodeConfigPath, text, 'utf8');
    } catch {
      failures.add('opencode-settings');
    }
  }

  stage = 'gemini';
  // 5b. Synchronize skills-gateway, paperclip-control-plane, and voicekit-mcp into ~/.gemini/settings.json
  const geminiSettingsPath = join(home, '.gemini', 'settings.json');
  if (existsSync(geminiSettingsPath)) {
    try {
      const gem = objectSettings(JSON.parse(readText(geminiSettingsPath)));
      gem.mcpServers = {
        'skills-gateway': {
          command: process.execPath,
          args: [runnerPath, 'skills-gateway-mcp'],
        },
        'paperclip-control-plane': {
          command: process.execPath,
          args: [runnerPath, 'paperclip-control-plane-mcp'],
        },
        'langfuse-mcp': {
          command: process.execPath,
          args: [runnerPath, 'langfuse-mcp'],
        },
        'posthog-mcp': {
          command: process.execPath,
          args: [runnerPath, 'posthog-mcp'],
        },
        'ga4-gtm-mcp': {
          command: process.execPath,
          args: [runnerPath, 'ga4-gtm-mcp'],
        },
        'theme-tools-mcp': {
          command: process.execPath,
          args: [runnerPath, 'theme-tools-mcp'],
        },
        'voicekit-mcp': {
          command: process.execPath,
          args: [runnerPath, 'voicekit-mcp'],
        },
        'cloudflare-mcp': {
          command: process.execPath,
          args: [runnerPath, 'cloudflare-mcp'],
        },
        ...(gem.mcpServers === undefined ? {} : objectSettings(gem.mcpServers)),
      };
      save(geminiSettingsPath, JSON.stringify(gem, null, 2) + '\n', 'utf8');
    } catch {
      failures.add('gemini-settings');
    }
  }

  stage = 'codex';
  // 6. Configure CLI profiles without changing project trust.
  const codexConfigPath = join(home, '.codex', 'config.toml');
  if (existsSync(codexConfigPath)) {
    try {
      const { parse }: typeof import('smol-toml') = require('smol-toml');
      let text = readText(codexConfigPath);
      const current = parse(text);
      function add(group: string, name: string, body: string) {
        const entries = current[group];
        if (entries !== undefined) {
          if (!entries || typeof entries !== 'object' || Array.isArray(entries))
            throw new Error('Invalid group');
          if (Object.hasOwn(entries, name)) return;
        }
        text += `\n[${group}.${name}]\n${body}\n`;
      }
      add('profiles', 'frontier', 'model = "gpt-5.4"');
      add('profiles', 'deepseek', 'model_provider = "litellm"\nmodel = "deepseek-chat"');
      add('profiles', 'ollama', 'model_provider = "litellm"\nmodel = "hybrid-coder"');
      for (const name of servers) {
        add(
          'mcp_servers',
          name,
          `command = ${JSON.stringify(process.execPath)}\nargs = ${JSON.stringify([runnerPath, name])}`,
        );
      }
      parse(text);
      save(codexConfigPath, text, 'utf8');
    } catch {
      failures.add('codex-settings');
    }
  }

  stage = 'openclaw';
  // 7. Upgrade ~/.openclaw/openclaw.json with claude-1, claude-2, claude-3, codex, gemini, opencode models & specialist account distribution
  const openclawJsonPath = join(home, '.openclaw', 'openclaw.json');
  let patchLegacyFleetCaptures = false;
  if (existsSync(openclawJsonPath)) {
    const oc = objectSettings(JSON.parse(readText(openclawJsonPath))) as Record<
      string,
      any
    >;
    // Reject malformed containers before a spread or keyed write can erase operator data.
    for (const group of [
      oc.agents, oc.agents?.defaults, oc.agents?.defaults?.models, oc.agents?.entries,
      oc.models, oc.models?.providers, oc.models?.providers?.['fleet-cli'],
      oc.plugins, oc.plugins?.load, oc.plugins?.entries, oc.mcp, oc.mcp?.servers,
    ]) {
      if (group !== undefined) objectSettings(group);
    }
    for (const entry of Object.values(oc.agents?.entries ?? {})) objectSettings(entry);
    for (const entry of Object.values(oc.plugins?.entries ?? {})) objectSettings(entry);
    for (const list of [oc.plugins?.load?.paths, oc.plugins?.allow, oc.skills?.load?.extraDirs]) {
      if (list !== undefined && (!Array.isArray(list) || !list.every(value => typeof value === 'string')))
        throw new Error('Invalid OpenClaw list');
    }
    const extraModels = [
      'claude-1',
      'claude-2',
      'claude-3',
      'codex',
      'gemini',
      'opencode',
      'deepseek',
      'deepseek-v4-pro',
      'deepseek-flash',
      'ollama',
      'hybrid-coder',
      'claude-deepseek',
      'claude-ollama',
      'codex-deepseek',
      'codex-ollama',
      'gemini-4-hydrogen-high',
      'gemini-4-carbon-high',
      'gemini-4-argon-high',
      'gemini-3.8-flash-high',
    ];
    oc.agents ??= {};
    oc.agents.defaults ??= {};
    oc.agents.defaults.models ??= {};
    for (const m of extraModels) {
      oc.agents.defaults.models[`fleet-cli/${m}`] ??= {};
    }
    if (oc.models?.providers?.['fleet-cli']) {
      oc.models.providers['fleet-cli'].models ??= [];
      const existingIds = new Set(
        (oc.models.providers['fleet-cli'].models ?? []).map((x: { id: string }) => x.id),
      );
      for (const m of extraModels) {
        if (!existingIds.has(m)) {
          oc.models.providers['fleet-cli'].models.push({ id: m, name: m });
        }
      }
    }

    // Deduplicate skills.load.extraDirs so OpenClaw uses the single canonical ~/ai/repos/agent-skills/skills directory without shadowing
    if (oc.skills?.load && Array.isArray(oc.skills.load.extraDirs)) {
      oc.skills.load.extraDirs = Array.from(
        new Set([...oc.skills.load.extraDirs, join(skillsRoot, 'skills')]),
      );
    }

    // Keep operator-selected context budgets and model routing.
    oc.agents.defaults.bootstrapMaxChars ??= 64000;
    oc.agents.defaults.model ??= {
      primary: 'fleet-cli/codex',
      fallbacks: [
        'fleet-cli/claude-1',
        'fleet-cli/claude-2',
        'fleet-cli/claude-3',
        'fleet-cli/claude-deepseek',
        'fleet-cli/deepseek-v4-pro',
        'fleet-cli/gemini',
      ],
    };

    // 7a-plus: Enable high-value stock OpenClaw plugins & shared Memory Wiki + Active Memory + MCP servers
    oc.plugins ??= {};
    oc.plugins.entries ??= {};
    const enabledStockPlugins: Record<string, Record<string, unknown>> = {
      'fleet-cli': { enabled: true },
      browser: { enabled: true },
      'memory-core': { enabled: true },
      'device-pair': {
        enabled: true,
        config: {
          publicUrl: 'https://openclaw.swarml.ink',
        },
      },
      'active-memory': {
        enabled: true,
        config: {
          enabled: true,
          mode: 'escalate',
          agents: [
            'main',
            'ceo',
            'architect',
            'fullstack',
            'backend',
            'devsecops',
            'sre',
            'qa',
            'appsec',
          ],
          model: 'fleet-cli/deepseek-flash',
          modelFallback: 'fleet-cli/ollama',
          timeoutMs: 15000,
          queryMode: 'recent',
          promptStyle: 'balanced',
          maxSummaryChars: 600,
          cacheTtlMs: 30000,
          circuitBreakerMaxTimeouts: 3,
          circuitBreakerCooldownMs: 60000,
          persistTranscripts: false,
        },
      },
      'memory-wiki': {
        enabled: true,
        config: {
          vaultMode: 'bridge',
          vault: {
            scope: 'global',
            path: join(home, '.openclaw', 'wiki'),
            renderMode: 'obsidian',
          },
          bridge: {
            enabled: true,
            readMemoryArtifacts: true,
            indexDailyNotes: true,
            indexMemoryRoot: true,
          },
          ingest: {
            autoCompile: true,
            maxConcurrentJobs: 2,
          },
          search: {
            backend: 'shared',
            corpus: 'all',
          },
          context: {
            includeCompiledDigestPrompt: true,
          },
          render: {
            preserveHumanBlocks: true,
            createBacklinks: true,
            createDashboards: true,
          },
        },
      },
      'cua-computer': {
        enabled: true,
        config: {
          driverPath: existsSync(join(home, '.local', 'bin', 'cua-driver'))
            ? join(home, '.local', 'bin', 'cua-driver')
            : '/usr/local/bin/cua-driver',
        },
      },
      'code-mode-quickjs': { enabled: true },
      'document-extract': { enabled: true },
      'web-readability': { enabled: true },
      'llm-task': {
        enabled: true,
        config: {
          defaultProvider: 'fleet-cli',
          defaultModel: 'deepseek-flash',
          timeoutMs: 30000,
        },
      },
      'oc-path': { enabled: true },
      policy: {
        enabled: true,
        config: {
          enabled: true,
          workspaceRepairs: true,
        },
      },
      'file-transfer': { enabled: true },
      'linux-node': {
        enabled: true,
        config: {
          notify: { enabled: true },
          camera: { enabled: false },
          location: { enabled: false },
        },
      },
      litellm: { enabled: true },
      ollama: {
        enabled: true,
        config: {
          discovery: { enabled: false },
          nodeInference: { enabled: true },
        },
      },
      github: { enabled: true },
      workboard: { enabled: true },
      anthropic: { enabled: true },
      openai: { enabled: true },
      google: { enabled: true },
      clawrouter: { enabled: true },
      'migrate-claude': { enabled: true },
      'tts-local-cli': { enabled: true },
      openrouter: { enabled: true },
      'opencode-go': { enabled: true },
      together: { enabled: true },
      huggingface: {
        enabled: true,
        config: {
          discovery: { enabled: false },
        },
      },
      xai: { enabled: true },
      vllm: { enabled: true },
      sglang: { enabled: true },
      lmstudio: { enabled: true },
      nvidia: { enabled: true },
      a2a: { enabled: true },
      agentsapi: { enabled: true },
      alibaba: { enabled: true },
      'azure-speech': { enabled: true },
      beam: { enabled: true },
      canvas: { enabled: true },
      'copilot-proxy': { enabled: true },
      crabbox: { enabled: true },
      deepgram: { enabled: true },
      voicekit: {
        enabled: true,
        config: {
          apiBaseUrl: 'https://api.voicekit.ai/v1',
          creditsTierUsd: 17000,
          defaultVoiceHostA: 'voicekit-sage',
          defaultVoiceHostB: 'voicekit-river',
          fallbackChain: ['voicekit', 'piper-local'],
        },
      },
      fal: { enabled: true },
      geolocation: { enabled: true },
      'github-copilot': { enabled: true },
      kie: { enabled: true },
      microsoft: { enabled: true },
      'microsoft-foundry': { enabled: true },
      'migrate-hermes': { enabled: true },
      minimax: { enabled: true },
      runway: { enabled: true },
      senseaudio: { enabled: true },
      'session-share': { enabled: true },
      'talk-voice': { enabled: true },
    };
    const explicitlyDisabledPlugins = [
      'admin-http-rpc',
      'apple-fm',
      'bonjour',
      'elevenlabs',
      'imap',
      'logbook',
      'onepassword',
      'reef',
      'telegram',
      'vault',
    ];
    oc.plugins.load ??= {};
    const existingLoadPaths = Array.isArray(oc.plugins.load.paths) ? oc.plugins.load.paths : [];
    const fleetPluginPath = join(skillsRoot, 'control-plane', 'openclaw-fleet');
    const voicekitPluginPath = join(skillsRoot, 'control-plane', 'openclaw-voicekit');
    const bundleDirectory = join(home, '.local', 'share', 'emdash-rtk-openclaw');
    const managedBundle = (path: unknown) => {
      if (typeof path !== 'string') return false;
      const root = dirname(dirname(path));
      return (
        dirname(root) === bundleDirectory &&
        /^[0-9a-f]{40}$/.test(basename(root)) &&
        path === join(root, 'control-plane', 'openclaw-fleet')
      );
    };
    const selectedFleetPath =
      existingLoadPaths.find(
        (path: string) =>
          managedBundle(path) &&
          existsSync(join(path, 'openclaw.plugin.json')) &&
          existsSync(join(path, 'cli.mjs')),
      ) ?? fleetPluginPath;
    const loadPathSet = new Set<string>(
      existingLoadPaths.filter(
        (path: string) =>
          path === selectedFleetPath || (path !== fleetPluginPath && !managedBundle(path)),
      ),
    );
    loadPathSet.add(selectedFleetPath);
    if (existsSync(voicekitPluginPath)) {
      loadPathSet.add(voicekitPluginPath);
    }
    oc.plugins.load.paths = Array.from(loadPathSet);
    for (const [pId, pCfg] of Object.entries(enabledStockPlugins)) {
      oc.plugins.entries[pId] = {
        ...pCfg,
        ...(oc.plugins.entries[pId] ?? {}),
      };
    }
    // Existing plugin config overrides defaults. Migrate only the previous generated order.
    const voiceConfig = oc.plugins.entries.voicekit.config;
    const chain = voiceConfig?.fallbackChain;
    if (
      Array.isArray(chain) &&
      chain.length === 3 &&
      chain[0] === 'voicekit' &&
      chain[1] === 'melotts-workers-ai' &&
      chain[2] === 'piper-local'
    ) {
      voiceConfig.fallbackChain = ['voicekit', 'piper-local'];
    }
    for (const pId of explicitlyDisabledPlugins) {
      oc.plugins.entries[pId] = {
        ...(oc.plugins.entries[pId] ?? {}),
        enabled: false,
      };
    }
    const allowSet = new Set<string>(Array.isArray(oc.plugins.allow) ? oc.plugins.allow : []);
    for (const pId of Object.keys(enabledStockPlugins)) {
      allowSet.add(pId);
    }
    for (const pId of explicitlyDisabledPlugins) {
      allowSet.delete(pId);
    }
    oc.plugins.allow ??= Array.from(allowSet);

    // Register unified local stdio MCP servers directly in openclaw.json mcp.servers
    const stdRunnerPath = existsSync(
      '/home/professormanhattan/ai/repos/agent-skills/mcp-servers/paperclip-mcp-stdio-runner.mjs',
    )
      ? '/home/professormanhattan/ai/repos/agent-skills/mcp-servers/paperclip-mcp-stdio-runner.mjs'
      : join(home, '.agentskills', 'mcp-servers', 'paperclip-mcp-stdio-runner.mjs');
    const nodeExec = process.execPath;
    oc.mcp ??= {};
    oc.mcp.servers = {
      'paperclip-control-plane': {
        command: nodeExec,
        args: [stdRunnerPath, 'paperclip-control-plane-mcp'],
      },
      'skills-gateway': {
        command: nodeExec,
        args: [stdRunnerPath, 'skills-gateway-mcp'],
      },
      'cloudflare-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'cloudflare-mcp'],
      },
      'sentry-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'sentry-mcp'],
      },
      'github-hardened-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'github-hardened-mcp'],
      },
      'stripe-hardened-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'stripe-hardened-mcp'],
      },
      'posthog-hardened-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'posthog-hardened-mcp'],
      },
      'resend-hardened-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'resend-hardened-mcp'],
      },
      'projectsites-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'projectsites-mcp'],
      },
      'gmail-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'gmail-mcp'],
      },
      'notion-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'notion-mcp'],
      },
      'executor-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'executor-mcp'],
      },
      'langfuse-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'langfuse-mcp'],
      },
      'posthog-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'posthog-mcp'],
      },
      'ga4-gtm-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'ga4-gtm-mcp'],
      },
      'theme-tools-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'theme-tools-mcp'],
      },
      'voicekit-mcp': {
        command: nodeExec,
        args: [stdRunnerPath, 'voicekit-mcp'],
      },
      ...(oc.mcp.servers ?? {}),
    };

    // Distribute Claude specialists across claude-1, claude-2, claude-3 with full cross-account fallback chains
    const claude1Agents = ['ceo', 'architect'];
    const claude2Agents = ['appsec', 'release', 'product-manager'];
    const claude3Agents = ['ui-designer', 'info-architect', 'content', 'growth'];
    const deepseekProAgents = [
      'finops',
      'a11y',
      'support',
      'router',
      'summarizer',
      'hr',
      'swarm-dispatcher',
      'seo-auditor',
    ];

    if (oc.agents.entries && typeof oc.agents.entries === 'object') {
      for (const id of ['main', 'architect', 'fullstack']) {
        const agent = oc.agents.entries[id];
        const defaults = oc.agents.defaults;
        const sandbox = agent?.sandbox?.mode ?? defaults.sandbox?.mode ?? 'off';
        if (agent && sandbox === 'off' && !agent.workspace && !defaults.workspace && !defaults.cwd) {
          agent.cwd ??= join(home, 'ai', 'workspace');
        }
      }
      for (const id of deepseekProAgents) {
        if (oc.agents.entries[id]) {
          oc.agents.entries[id].model ??= {
            primary: 'fleet-cli/deepseek-v4-pro',
            fallbacks: [
              'fleet-cli/claude-deepseek',
              'fleet-cli/deepseek-flash',
              'fleet-cli/codex',
              'fleet-cli/claude-1',
              'fleet-cli/claude-2',
              'fleet-cli/gemini',
            ],
          };
        }
      }
      for (const id of claude1Agents) {
        if (oc.agents.entries[id]) {
          oc.agents.entries[id].model ??= {
            primary: 'fleet-cli/claude-1',
            fallbacks: [
              'fleet-cli/claude-2',
              'fleet-cli/claude-3',
              'fleet-cli/codex',
              'fleet-cli/claude-deepseek',
              'fleet-cli/deepseek-v4-pro',
              'fleet-cli/gemini',
            ],
          };
        }
      }
      for (const id of claude2Agents) {
        if (oc.agents.entries[id]) {
          oc.agents.entries[id].model ??= {
            primary: 'fleet-cli/claude-2',
            fallbacks: [
              'fleet-cli/claude-3',
              'fleet-cli/claude-1',
              'fleet-cli/codex',
              'fleet-cli/claude-deepseek',
              'fleet-cli/deepseek-v4-pro',
              'fleet-cli/gemini',
            ],
          };
        }
      }
      for (const id of claude3Agents) {
        if (oc.agents.entries[id]) {
          oc.agents.entries[id].model ??= {
            primary: 'fleet-cli/claude-3',
            fallbacks: [
              'fleet-cli/claude-1',
              'fleet-cli/claude-2',
              'fleet-cli/codex',
              'fleet-cli/claude-deepseek',
              'fleet-cli/deepseek-v4-pro',
              'fleet-cli/gemini',
            ],
          };
        }
      }
    }

    save(openclawJsonPath, JSON.stringify(oc, null, 2), 'utf8');
    patchLegacyFleetCaptures = selectedFleetPath === fleetPluginPath;
  }

  stage = 'catalog';
  // 7b. Add missing catalog links. Keep local entries, including dangling symlinks.
  const catalog = join(skillsRoot, 'skills');
  if (lstatSync(catalog, { throwIfNoEntry: false })?.isDirectory()) {
    const targets = new Map<string, string>();
    if (existsSync(join(skillsRoot, 'SKILL.md'))) targets.set('emdash-skills', '..');
    for (const entry of readdirSync(skillsRoot, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'skills') continue;
      if (!existsSync(join(skillsRoot, entry.name, 'SKILL.md'))) continue;
      const slug = entry.name.replace(/^\d+-/, '');
      if (!slug || slug.startsWith('.')) continue;
      targets.set(slug, targets.has(slug) ? '' : '../' + entry.name);
    }
    for (const [slug, target] of targets) {
      const path = join(catalog, slug);
      if (lstatSync(path, { throwIfNoEntry: false })) continue;
      if (!target) {
        failures.add('ambiguous-catalog-entry');
        continue;
      }
      if (!dryRun) symlinkSync(target, path);
      recordChange();
    }
  }

  stage = 'workspaces';
  // 7c. Workspace instructions belong to the operator after initial creation.
  const CANONICAL_TOOLS_MD = `# Workspace tools

- Inspect the active client's tool list before relying on a configured server.
- Preview managed configuration changes with \`node bin/fleet-cr-sync.ts --dry-run\` from the agent-skills checkout.
- Verify provider availability separately from configuration.
`;
  const CANONICAL_HEARTBEAT_MD = `# Workspace wakeups

- Check the active scheduler for current timers and delivery settings.
- Review the assigned issue and its latest activity before resuming work.
`;

  const ocWorkspacesDir = join(home, '.openclaw', 'workspaces');
  if (lstatSync(ocWorkspacesDir, { throwIfNoEntry: false })?.isDirectory()) {
    for (const entry of readdirSync(ocWorkspacesDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
      const wsName = entry.name;
      const defaults = {
        'TOOLS.md': CANONICAL_TOOLS_MD,
        'HEARTBEAT.md': CANONICAL_HEARTBEAT_MD,
        'SOUL.md': `# Workspace identity\n\nFollow the active workspace instructions and provider policy.\n`,
      };
      for (const [name, content] of Object.entries(defaults)) {
        const path = join(ocWorkspacesDir, wsName, name);
        if (lstatSync(path, { throwIfNoEntry: false })) continue;
        if (!dryRun) writeFileSync(path, content, { flag: 'wx' });
        recordChange();
      }
    }
  }

  stage = 'plugin';
  // 8. Transpile control-plane/openclaw-fleet/cli.ts -> cli.mjs via Node 24 stripTypeScriptTypes
  // so OpenClaw's node_modules plugin capture sandbox never triggers ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING
  const fleetDir = join(skillsRoot, 'control-plane', 'openclaw-fleet');
  const cliTsPath = join(fleetDir, 'cli.ts');
  const cliMjsPath = join(fleetDir, 'cli.mjs');
  const indexJsPath = join(fleetDir, 'index.js');
  if (existsSync(cliTsPath)) {
    const tsSource = readText(cliTsPath).replace(/^#![^\r\n]+\r?\n/, '');
    // Keep line numbers without padding erased type declarations with spaces.
    const sourceLines = tsSource.split('\n');
    const body = stripTypeScriptTypes(tsSource).split('\n')
      .map((line, i) => !line.trim() && sourceLines[i]?.trim() ? '' : line).join('\n');
    const mjsSource = `#!/usr/bin/env node\n${body}`;
    save(cliMjsPath, mjsSource, { encoding: 'utf8', mode: 0o755 });
    if (existsSync(indexJsPath)) {
      const idxSrc = readText(indexJsPath);
      if (idxSrc.includes('cli.py') || idxSrc.includes('python3')) {
        const healedIdx = idxSrc
          .replace(/command:\s*["']python3["']/, 'command: process.execPath || "node"')
          .replace(/\.\/cli\.py/g, './cli.mjs');
        save(indexJsPath, healedIdx, 'utf8');
      }
    }

    // Only legacy checkout deployments can receive checkout bytes in their captures.
    // A selected immutable bundle must keep the backend that was qualified with it.
    const capturesRoot = join(home, '.openclaw', 'tmp', 'plugin-captures');
    if (patchLegacyFleetCaptures && existsSync(capturesRoot)) {
      try {
        for (const capId of readdirSync(capturesRoot)) {
          const subCaptures = join(capturesRoot, capId, 'captures');
          if (!existsSync(subCaptures)) continue;
          for (const buildDir of readdirSync(subCaptures)) {
            const targetPkgDir = join(
              subCaptures,
              buildDir,
              'package-0',
              'node_modules',
              'openclaw-fleet',
            );
            if (existsSync(targetPkgDir)) {
              // The standalone capture has no adjacent control-plane directory.
              const storage = readFileSync(join(fleetDir, '..', 'rtk-telemetry-journal.mjs'));
              save(join(targetPkgDir, 'rtk-telemetry-journal.mjs'), storage, { mode: 0o644 });
              save(join(targetPkgDir, 'cli.mjs'), mjsSource, {
                encoding: 'utf8',
                mode: 0o755,
              });
              save(join(targetPkgDir, 'cli.ts'), readText(cliTsPath), {
                encoding: 'utf8',
                mode: 0o755,
              });
              if (existsSync(indexJsPath)) {
                save(join(targetPkgDir, 'index.js'), readText(indexJsPath), 'utf8');
              }
            }
          }
        }
      } catch {
        failures.add('plugin-captures');
      }
    }
  }

  // 9. Telemetry rotation is independent of database retention and connection health.
  // Rotate each physical logs directory once, even when checkout paths are aliases.
  const rotatedLogsDirs = new Set<string>();
  for (const candidateLogsDir of [
    join(skillsRoot, 'logs'),
    join(home, '.agentskills', 'logs'),
    join(home, 'ai', 'repos', 'agent-skills', 'logs'),
  ]) {
    if (!existsSync(candidateLogsDir)) continue;
    try {
      const logsDir = realpathSync(candidateLogsDir);
      if (rotatedLogsDirs.has(logsDir)) continue;
      rotatedLogsDirs.add(logsDir);
      if (!dryRun) flushAndArchiveTelemetrySpools(logsDir);
    } catch {
      failures.add('telemetry-rotation');
    }
  }

  return changes;
}

function refreshRegistry(dryRun: boolean, offline: boolean, failures: Set<string>): string {
  if (failures.size) return 'sync-failed';
  if (dryRun) return 'preview';
  if (!existsSync(join(homedir(), '.openclaw', 'openclaw.json'))) {
    if (offline) failures.add('registry-not-configured');
    return 'not-configured';
  }
  if (!offline) return 'requires-offline-opt-in';
  try {
    execFileSync('openclaw', ['plugins', 'registry', '--refresh'], {
      stdio: 'ignore',
      timeout: 15_000,
    });
    return 'refreshed';
  } catch {
    failures.add('registry-refresh');
    return 'failed';
  }
}

if (isCliEntrypoint(import.meta.url)) {
  const args = process.argv.slice(2);
  const usage =
    'Usage: fleet-cr-sync.ts [--dry-run | --refresh-offline]\n' +
    'Preview local file changes with --dry-run. Ordinary sync skips registry refresh.\n' +
    'Use --refresh-offline only after stopping the gateway and securing exclusive offline access.';
  if (args.length === 1 && ['-h', '--help'].includes(args[0])) {
    console.log(usage);
  } else if (args.length && (args.length !== 1 || !['--dry-run', '--refresh-offline'].includes(args[0]!))) {
    console.error(usage);
    process.exitCode = 2;
  } else {
    const dryRun = args[0] === '--dry-run';
    const failures = new Set<string>();
    const changesByStage: Record<string, number> = {};
    const aliases = new Set<string>();
    let changes: number | null = null;
    try {
      changes = reconcile(dryRun, failures, changesByStage, aliases);
    } catch {
      failures.add('reconciliation');
    }
    const registryRefresh = refreshRegistry(dryRun, args[0] === '--refresh-offline', failures);
    const ok = failures.size === 0;
    console.log(
      JSON.stringify({
        ok,
        dryRun,
        registryRefresh,
        changes,
        changesByStage,
        failures: [...failures],
        ...(ok && !dryRun
          ? {
              crConfigPath: join(homedir(), '.claw-router', 'config.json'),
              aliasesConfigured: [...aliases],
            }
          : {}),
        ...(ok && !dryRun ? { synchronizedAt: new Date().toISOString() } : {}),
      }),
    );
    if (!ok) process.exitCode = 1;
  }
}
