import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { visit } from 'jsonc-parser';

const source = join(import.meta.dirname, '../../templates/lint-stack');
const read = path => readFileSync(path, 'utf8');
const asset = path => read(join(source, path));
const usage = 'install-lint-stack.sh [project] [--dry-run] [--replace] [--config-only | --install-deps]';
const managers = {
  npm: ['install', '--save-dev', '--save-exact'],
  pnpm: ['add', '-D', '-E'],
  yarn: ['add', '-D', '-E'],
  bun: ['add', '-d', '--exact'],
};
const locks = {
  'package-lock.json': 'npm', 'npm-shrinkwrap.json': 'npm', 'yarn.lock': 'yarn',
  'pnpm-lock.yaml': 'pnpm', 'bun.lock': 'bun', 'bun.lockb': 'bun',
};
const want = {
  lint: 'lefthook run pre-commit --all-files',
  'lint:fix': 'lefthook run pre-commit --all-files',
  format: 'prettier --write . "!.lint-stack-backup-*/**"',
  commit: 'cz',
  release: 'semantic-release',
  'lint:semgrep': 'semgrep --config=./.semgrep',
  'lint:knip': 'knip',
  'lint:jscpd': 'jscpd',
  'precommit:audit': 'lefthook run pre-commit --all-files && lefthook run pre-push --all-files',
  'lint:improve': 'bash ~/.agentskills/bin/lint-auto-improve.sh',
  'sha-pin': 'node ~/.agentskills/scripts/sha-pin-actions.mjs .github/workflows/*.yml',
  'sha-pin:check': 'node ~/.agentskills/scripts/sha-pin-actions.mjs --check .github/workflows/*.yml',
  'sha-pin:bump': 'node ~/.agentskills/scripts/sha-pin-actions.mjs --bump .github/workflows/*.yml',
  'security:audit': 'bash ~/.agentskills/bin/security-supply-chain.sh',
  'recap': 'bash ~/.agentskills/bin/session-recap.sh',
  'recap:today': 'bash ~/.agentskills/bin/session-recap.sh today',
  'recap:json': 'bash ~/.agentskills/bin/session-recap.sh today --json',
  'recap:week': 'bash ~/.agentskills/bin/session-recap.sh 50',
  'recap:month': 'bash ~/.agentskills/bin/session-recap.sh 200',
  'security:audit:json': 'bash ~/.agentskills/bin/security-supply-chain.sh --json',
  'lint:improve:json': 'bash ~/.agentskills/bin/lint-auto-improve.sh --json',
};

function manifest(text) {
  const pkg = JSON.parse(text);
  const stack = [];
  visit(text, {
    onObjectBegin() { stack.push(new Set()); },
    onObjectEnd() { stack.pop(); },
    onObjectProperty(key) {
      if (stack.at(-1).has(key)) throw new Error('Duplicate package.json key ' + key);
      stack.at(-1).add(key);
    },
  });
  function object(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected object in ' + label);
  }
  object(pkg, 'package.json');
  for (const key of ['scripts', 'config', 'dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    if (Object.hasOwn(pkg, key)) object(pkg[key], key);
  }
  return pkg;
}

// Check every parent before looking through it, including dangling links.
function exists(file) {
  let path = '.';
  for (const part of file.split('/')) {
    path = join(path, part);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat) return false;
    if (path === file ? !stat.isFile() : !stat.isDirectory()) throw new Error('Unexpected file or link at ' + path);
  }
  return true;
}

function write(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  const temporary = file + '.' + randomUUID();
  try {
    writeFileSync(temporary, text, { flag: 'wx', mode: lstatSync(file, { throwIfNoEntry: false })?.mode });
    renameSync(temporary, file);
  } finally {
    rmSync(temporary, { force: true });
  }
}

function main() {
  const flag = { type: 'boolean' };
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    'config-only': flag, 'install-deps': flag, 'dry-run': flag, replace: flag, help: flag,
  } });
  if (values.help) return console.log(usage);
  const configure = values['config-only'];
  if (positionals.length > 1 || (configure && values['install-deps'])) throw new Error(usage);
  process.chdir(positionals[0] ?? '.');
  const names = readdirSync('.');
  const pkg = exists('package.json') ? manifest(read('package.json')) : null;
  const lockfiles = Object.keys(locks).filter(exists);
  const selected = new Set(lockfiles.map(file => locks[file]));
  if (pkg && Object.hasOwn(pkg, 'packageManager')) {
    const match = /^(npm|pnpm|yarn|bun)@[^\s]+$/.exec(pkg.packageManager);
    if (!match) throw new Error('Unsupported packageManager');
    selected.add(match[1]);
  }
  if (selected.size > 1) throw new Error('Conflicting package managers');
  const manager = [...selected][0] ?? 'npm';
  const writes = new Map();
  const originals = new Set();
  function plan(file, content, replace = values.replace) {
    if (exists(file)) {
      if (read(file) === content) return true;
      if (!replace) {
        console.log('Preserving', file);
        return false;
      }
      originals.add(file);
    }
    writes.set(file, content);
    return true;
  }
  function copy(file, alternatives, key) {
    if ((key && pkg && Object.hasOwn(pkg, key)) || names.some(name => name !== file && alternatives?.test(name))) {
      console.log('Preserving alternative to', file);
      return false;
    }
    return plan(file, asset(file));
  }
  let hooks = copy('lefthook.yml', /^\.?lefthook\.(?:ya?ml|toml|json)$/);
  if (hooks) {
    for (const file of ['gitmoji-enforce.sh', 'log-check.sh']) {
      if (!plan('.lint-stack/' + file, asset('scripts/' + file))) hooks = false;
    }
  }
  copy('.editorconfig');
  copy('.markdownlint.jsonc', /^\.markdownlint(?:rc|\..+)$/);
  copy('.yamllint.yml', /^\.yamllint(?:\.yaml)?$/);
  if (!names.includes('jscpd.json') && !pkg?.jscpd) plan('.jscpd.json', asset('jscpd.json'));
  copy('.semgrep/baseline.yml');
  for (const name of readdirSync(join(source, 'semgrep-custom')).filter(name => name.endsWith('.yml'))) {
    plan('.semgrep/custom/' + name, asset('semgrep-custom/' + name));
  }
  plan('.lint-history/.gitignore', '*.log\nproposals/\n');
  if (names.some(name => name.startsWith('Dockerfile'))) copy('.hadolint.yaml', /^\.hadolint\.yml$/);
  if (names.some(name => name.endsWith('.py')) && !names.some(name => /^\.?ruff\.toml$/.test(name))) {
    plan('pyproject.toml', '[tool.ruff]\nline-length = 120\ntarget-version = "py311"\n\n[tool.ruff.lint]\nselect = ["E", "F", "W", "UP", "I", "B", "C4", "PIE", "RUF"]\nignore = ["E501"]\n', false);
  }

  let dependencies = [];
  if (pkg) {
    copy('commitlint.config.cjs', /^(?:\.commitlintrc|commitlint\.config\.)/, 'commitlint');
    copy('release.config.cjs', /^(?:\.releaserc|release\.config\.)/, 'release');
    copy('.prettierrc.cjs', /^(?:\.prettierrc|prettier\.config\.)/, 'prettier');
    copy('.stylelintrc.cjs', /^(?:\.stylelintrc|stylelint\.config\.)/, 'stylelint');
    copy('eslint.config.mjs', /^(?:\.eslintrc|eslint\.config\.)/, 'eslintConfig');
    copy('.gitmessage');
    const before = JSON.stringify(pkg);
    pkg.scripts ??= {};
    for (const [key, value] of Object.entries(want)) {
      if (values.replace || !Object.hasOwn(pkg.scripts, key)) pkg.scripts[key] = value;
    }
    pkg.config ??= {};
    if (values.replace || !Object.hasOwn(pkg.config, 'commitizen') || pkg.config.commitizen?.path === 'cz-emoji') {
      if (copy('.czrc') && (values.replace || !pkg.config.commitizen)) pkg.config.commitizen = { path: 'cz-emoji' };
    }
    if (before !== JSON.stringify(pkg)) plan('package.json', JSON.stringify(pkg, null, 2) + '\n', true);
    const pins = JSON.parse(asset('dev-dependencies.json'));
    dependencies = Object.entries(pins)
      .filter(([name]) => ![pkg.dependencies, pkg.devDependencies, pkg.peerDependencies, pkg.optionalDependencies]
        .some(group => group && Object.hasOwn(group, name)))
      .map(([name, version]) => name + '@' + version);
    if (!configure && dependencies.length) {
      originals.add('package.json');
      for (const file of lockfiles) originals.add(file);
    }
  }
  for (const file of writes.keys()) console.log('Configure', file);
  if (dependencies.length) console.log(configure ? 'Uninstalled defaults' : manager, dependencies.join(' '));
  if (values['dry-run']) return;
  if (originals.size) {
    const backup = mkdtempSync('.lint-stack-backup-');
    console.log('Backup', backup);
    write(join(backup, '.gitignore'), '*\n');
    for (const file of originals) {
      mkdirSync(dirname(join(backup, file)), { recursive: true });
      copyFileSync(file, join(backup, file));
    }
  }
  for (const [file, content] of writes) write(file, content);
  if (configure) return;
  const env = { ...process.env };
  for (const key of ['GIT_DIR', 'GIT_COMMON_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_PREFIX']) delete env[key];
  function run(command, args, environment = env) {
    const result = spawnSync(command, args, { env: environment, stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(command + ' failed with ' + (result.signal ?? result.status));
  }
  if (values['install-deps']) {
    const tools = ['gitleaks', 'trufflehog', 'trivy', 'snyk', 'semgrep', 'shellcheck', 'shfmt', 'yamllint', 'actionlint', 'hadolint'];
    if (names.some(name => name.endsWith('.py') || name === 'pyproject.toml')) tools.push('ruff');
    // Binaries whose Homebrew formula name differs from the command they install.
    const formulas = { snyk: 'snyk-cli' };
    const missing = tools.filter(tool => spawnSync('which', [tool], { env }).status !== 0);
    if (missing.length) run('brew', ['install', ...missing.map(tool => formulas[tool] ?? tool)]);
  }
  // Lefthook 2.3.2 only suppresses postinstall when CI is set and LEFTHOOK is disabled.
  if (dependencies.length) run(manager, [...managers[manager], ...dependencies], { ...env, CI: 'true', LEFTHOOK: '0', INIT_CWD: process.cwd() });
  const git = (...args) => spawnSync('git', args, { env, encoding: 'utf8' });
  const root = git('rev-parse', '--show-toplevel');
  if (root.status !== 0 || realpathSync(root.stdout.trimEnd()) !== process.cwd()) {
    return console.log('Skipping Git setup outside repository root');
  }
  const hookDir = git('rev-parse', '--git-path', 'hooks');
  const occupied = hookDir.status !== 0 || ['pre-commit', 'commit-msg', 'pre-push'].some(name =>
    lstatSync(join(hookDir.stdout.trimEnd(), name), { throwIfNoEntry: false }));
  if (pkg && hooks && !occupied && git('config', '--get', 'core.hooksPath').status === 1) {
    const binary = 'node_modules/.bin/lefthook';
    run(lstatSync(binary, { throwIfNoEntry: false }) ? './' + binary : 'lefthook', ['install']);
  } else console.log('Preserving existing hook configuration');
  if (pkg && git('config', '--get', 'commit.template').status === 1) {
    run('git', ['config', '--local', 'commit.template', '.gitmessage']);
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
