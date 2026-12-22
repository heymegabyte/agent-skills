#!/usr/bin/env node
// Regenerate the checkout map or compare it without writing. Requires Python 3.9+ and PyYAML 6.
import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isCliEntrypoint } from './lib/cli-entrypoint.mjs';
import { discoverSkills } from './lib/skill-catalog.mjs';

const root = join(import.meta.dirname, '..');
const read = (name) => JSON.parse(readFileSync(join(root, name), 'utf8'));
const entries = (name) => readdirSync(join(root, name), { withFileTypes: true });
const code = (value) => '`' + value + '`';
const link = (name, path) => '[' + code(name) + '](../' + path + ')';
const prose = (value) =>
  value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[\\`*_[\]<>|~]/g, '\\$&');

// Share YAML parsing, duplicate-key handling, pack ownership checks and sibling alias rules.
function metadata() {
  const program = String.raw`
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path('bin/lib').resolve()))
from agent_metadata import read_profile
from pack_contract import pack_members, verify, load

packs = pack_members()
report = verify(packs)
rows = []
for name, members in packs.items():
    path = Path('_packs', name + '.yml')
    data = load(path, path.read_text(encoding='utf-8'))
    rows.append([name, data['description'], sorted(members)])

def documents(directory):
    result = []
    for path in sorted(Path(directory).glob('*.md')):
        if path.name == 'BACKGROUND-OUTPUT.md' and directory == 'agents':
            continue
        description = read_profile(path).get('description')
        if not isinstance(description, str) or not description.strip():
            raise ValueError(f'{path}: missing description')
        result.append([path.stem, path.resolve().stem, description])
    if not result:
        raise ValueError(f'No entries in {directory}')
    return result

print(json.dumps([rows, report['rules'], documents('commands'), documents('agents'), documents('output-styles')]))
`;
  return JSON.parse(
    execFileSync('python3', ['-B', '-c', program], {
      cwd: root,
      encoding: 'utf8',
      timeout: 30000,
      maxBuffer: 8 * 1024 * 1024,
    }),
  );
}

function skills() {
  const catalog = discoverSkills(root);
  const declared = read('.claude-plugin/plugin.json').skills;
  if (
    !Array.isArray(declared) ||
    declared.length !== catalog.length ||
    catalog.some(({ dir }) => !declared.includes('./' + dir))
  ) {
    throw new Error('Plugin and release skill catalogs differ');
  }
  return [
    '## Skills',
    '',
    catalog.length +
      ' plugin skills. Reference counts include declared submodules and Markdown files in each references directory.',
    '',
    '| Skill | Directory | References |',
    '| --- | --- | --- |',
    ...catalog.map(
      ({ name, dir, path, referencePaths }) =>
        '| ' + link(name, path) + ' | ' + code(dir) + ' | ' + new Set(referencePaths).size + ' |',
    ),
  ];
}

function rules(packs, count) {
  const lines = ['## Rules', '', count + ' distinct rules. A rule can appear in multiple packs.'];
  for (const [name, , members] of packs) {
    const rules = members.filter((member) => member.startsWith('rules/'));
    if (rules.length === 0) continue;
    lines.push(
      '',
      '### ' + name,
      '',
      ...rules.map((path) => '- ' + link(path.slice(6), path + '.md')),
    );
  }
  return lines;
}

function outputStyles(styles) {
  const declared = read('.claude-plugin/plugin.json').outputStyles;
  const paths = new Set(styles.map(([name]) => './output-styles/' + name + '.md'));
  if (!Array.isArray(declared) || declared.some((path) => !paths.has(path))) {
    throw new Error('Invalid output style declaration');
  }
  return [
    '## Output styles',
    '',
    'The [plugin manifest](../.claude-plugin/plugin.json) explicitly lists the files marked yes.',
    '',
    '| Style | Listed | Description |',
    '| --- | --- | --- |',
    ...styles.map(([name, , description]) => {
      const path = 'output-styles/' + name + '.md';
      return (
        '| ' +
        link(name, path) +
        ' | ' +
        (declared.includes('./' + path) ? 'yes' : 'no') +
        ' | ' +
        prose(description) +
        ' |'
      );
    }),
  ];
}

function scripts() {
  const files = entries('bin')
    .filter(
      (e) =>
        e.isFile() && (/\.(?:mjs|js|ts|sh|py)$/.test(e.name) || /^emdash-[\w-]+$/.test(e.name)),
    )
    .map((e) => e.name)
    .sort();
  return [
    '## Validators and tools',
    '',
    files.length +
      ' top-level JavaScript, TypeScript, shell, Python and extensionless Emdash scripts in `bin/`. This includes tests and helpers.',
    '',
    ...files.map((file) => '- ' + link(file, 'bin/' + file)),
  ];
}

function hooks() {
  const { hooks } = read('hooks/hooks.json');
  const lines = [
    '## Hooks',
    '',
    'The [hook configuration](../hooks/hooks.json) declares these handlers and their timeouts in seconds. Local registration and execution depend on the client.',
    '',
  ];
  if (!hooks || Array.isArray(hooks) || !Object.keys(hooks).length)
    throw new Error('Invalid hook inventory');
  for (const event of Object.keys(hooks).sort()) {
    if (!Array.isArray(hooks[event]) || !hooks[event].length)
      throw new Error('Invalid hook event ' + event);
    for (const group of hooks[event]) {
      if (!Array.isArray(group.hooks) || !group.hooks.length)
        throw new Error('Missing handlers for ' + event);
      for (const { type, command, timeout } of group.hooks) {
        if (
          type !== 'command' ||
          (timeout !== undefined && (!Number.isFinite(timeout) || timeout <= 0)) ||
          typeof command !== 'string' ||
          !command.trim() ||
          /[`\r\n]/.test(command)
        )
          throw new Error('Unsupported hook handler for ' + event);
        const entry = /^(?:node|bash) "\$\{CLAUDE_PLUGIN_ROOT\}\/((?:bin|hooks)\/[\w.-]+)"$/.exec(
          command,
        );
        if (!entry || !lstatSync(join(root, entry[1])).isFile())
          throw new Error('Expected a plugin-local command script for ' + event);
        lines.push(
          '- ' +
            code(event) +
            ' — ' +
            code(command) +
            (timeout === undefined ? '' : ' (' + timeout + ' s)'),
        );
      }
    }
  }
  return lines;
}

function servers({ count, servers, toolCount }) {
  const dirs = entries('mcp-servers')
    .filter((e) => e.isDirectory() && e.name.endsWith('-mcp'))
    .map((e) => e.name)
    .sort();
  if (!Array.isArray(servers) || !count || count !== dirs.length || count !== servers.length)
    throw new Error('MCP registry count differs from checkout');
  const byName = new Map(servers.map((server) => [server.name, server]));
  if (toolCount !== servers.reduce((sum, server) => sum + server.toolCount, 0)) {
    throw new Error('MCP registry tool total differs from entries');
  }
  const lines = [
    count +
      ' implementations in the [registry](../mcp-servers/_registry.json). Choose the canonical implementation for each integration. A hardened variant supersedes its paired base.',
    '',
    'Counts cover listed names per source package and include repeated names across variants. Use `tools/list` on a configured connection to check available tools.',
    '',
    '| Server | Variant | Canonical | Listed names |',
    '| --- | --- | --- | --- |',
  ];
  for (const name of dirs) {
    const server = byName.get(name);
    const hardened = name.endsWith('-hardened-mcp');
    const base = name.replace(/-hardened-mcp$/, '-mcp');
    const canonical = hardened || !byName.has(name.replace(/-mcp$/, '-hardened-mcp'));
    if (
      !server ||
      server.variant !== (hardened ? 'hardened' : 'base') ||
      server.canonical !== canonical ||
      server.supersedes !== (hardened && byName.has(base) ? base : null) ||
      !Number.isSafeInteger(server.toolCount) ||
      server.toolCount < 0 ||
      server.mainEntry !== 'mcp-server/src/index.ts' ||
      !lstatSync(join(root, 'mcp-servers', name, server.mainEntry)).isFile()
    )
      throw new Error('Invalid MCP registry entry ' + name);
    lines.push(
      '| ' +
        link(name, 'mcp-servers/' + name + '/' + server.mainEntry) +
        ' | ' +
        server.variant +
        ' | ' +
        (server.canonical ? 'yes' : 'no') +
        ' | ' +
        server.toolCount +
        ' |',
    );
  }
  return lines;
}

function renderPrefix() {
  const [packs, ruleCount, commands, agents, styles] = metadata();
  const profiles = agents.filter(([name, target]) => name === target);
  const aliases = agents.filter(([name, target]) => name !== target);
  return [
    '<!-- Generated by bin/gen-architecture-map.mjs. Edit the source catalogs and regenerate. -->',
    '',
    '# Plugin Architecture Map',
    '',
    'Start with the [router](../_router.md). Use Node 24, Python 3.9+ and PyYAML 6 to run `node bin/gen-architecture-map.mjs` from the checkout. Add `--check` to detect drift without writing.',
    '',
    '## Packs',
    '',
    packs.length +
      ' packs. Members include rules, skills and scripts. See the [pack format](../_packs/README.md) for membership and validation checks.',
    '',
    '| Pack | Description | Members |',
    '| --- | --- | --- |',
    ...packs.map(
      ([name, description, members]) =>
        '| ' +
        link(name, '_packs/' + name + '.yml') +
        ' | ' +
        prose(description) +
        ' | ' +
        members.length +
        ' |',
    ),
    '',
    ...skills(),
    '',
    ...rules(packs, ruleCount),
    '',
    '## Commands',
    '',
    commands.length + ' command definitions. Client namespaces may change the invocation.',
    '',
    ...commands.map(
      ([name, , description]) =>
        '- ' + link('/' + name, 'commands/' + name + '.md') + ' — ' + prose(description),
    ),
    '',
    '## Agents',
    '',
    profiles.length + ' profiles and ' + aliases.length + ' checkout aliases.',
    '',
    ...profiles.map(
      ([name, , description]) =>
        '- ' + link(name, 'agents/' + name + '.md') + ' — ' + prose(description),
    ),
    '',
    '### Profile aliases',
    '',
    ...aliases.map(
      ([name, target]) => '- ' + code(name) + ' → ' + link(target, 'agents/' + target + '.md'),
    ),
    '',
    ...outputStyles(styles),
    '',
    ...scripts(),
    '',
    ...hooks(),
    '',
    '## MCP servers',
    '',
  ].join('\n');
}

export function architectureMap(registry) {
  const docs = join(root, 'docs');
  const path = join(docs, 'ARCHITECTURE.md');
  const directory = lstatSync(docs, { throwIfNoEntry: false });
  if (directory && !directory.isDirectory()) throw new Error('Expected a docs directory');
  const output = lstatSync(path, { throwIfNoEntry: false });
  if (output && (!output.isFile() || output.nlink > 1))
    throw new Error('Expected an unlinked regular output file');
  const prefix = renderPrefix();
  const content = prefix + ['', ...servers(registry), ''].join('\n');
  const previous = output ? readFileSync(path, 'utf8') : null;
  return { docs, path, content, previous, prefix };
}

function main(args) {
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
    console.error('Usage: node bin/gen-architecture-map.mjs [--check]');
    return 2;
  }
  const { docs, path, content, previous } = architectureMap(read('mcp-servers/_registry.json'));
  if (previous === content) return 0;
  if (args[0] === '--check') {
    console.error('Stale architecture map. Run node bin/gen-architecture-map.mjs');
    return 1;
  }
  mkdirSync(docs, { recursive: true });
  writeFileSync(path, content, 'utf8');
  console.log('Wrote docs/ARCHITECTURE.md');
  return 0;
}

if (isCliEntrypoint(import.meta)) process.exitCode = main(process.argv.slice(2));
