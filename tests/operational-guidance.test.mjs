import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const guide = read('reference/litellm-gateway.md');
const policy = read('rules/agent-provider-policy.md');

test('operator guide names existing policy and launcher artifacts', () => {
  const paths = [...guide.matchAll(/`((?:rules|bin)\/[\w./-]+)`/g)].map((match) => match[1]);
  for (const path of paths) assert.ok(read(path).length);
  for (const path of ['rules/agent-provider-policy.md', 'bin/opencode-deepseek.sh']) {
    assert.ok(paths.includes(path), path);
  }
});

test('documented model selections match the provider policy', () => {
  const routes = [...guide.matchAll(/opencode-deepseek\.sh run -m (\S+)/g)].map((match) => match[1]);
  assert.deepEqual(routes.sort(), ['litellm/deepseek-v4-pro', 'litellm/hybrid-coder']);
  for (const route of routes) assert.ok(policy.includes(route), route);
  assert.ok(guide.includes('paperclip/auto') && policy.includes('paperclip/auto'));
});

test('internal traffic and credentials stay inside the approved boundary', () => {
  assert.ok(guide.includes('Never route internal requests through Cloudflare AI Gateway'));
  assert.ok(!/cf-aig-authorization|Authorization: Bearer <MASTER>/i.test(guide));
  assert.ok(guide.includes('LITELLM_API_KEY') && guide.includes('scoped virtual key'));
  assert.ok(guide.includes('Discovery does not prove inference'));
});

const fleetGuide = read('control-plane/FLEET.md');
const hostGuides = {
  legion: read('machines/legion-linux-workstation.md'),
  omen: read('machines/omen-linux-workstation.md'),
  retired: read('machines/ubuntu-proxmox-primary.md'),
};

test('fleet entrypoints select the dedicated hosts and one orchestrator', () => {
  const selected = [
    read('README.md').split('## Persistent AI fleet')[1]?.split('\n## ')[0],
    fleetGuide.split('## Historical reference')[0],
    policy.split('## Fleet management')[1]?.split('## HARD provider rules')[0],
  ];
  for (const section of selected) {
    assert.ok(section, 'missing active fleet policy');
    assert.match(section, /Paperclip on Legion/);
    assert.match(section, /Kasm Workspaces on Omen/);
    assert.match(section, /sole orchestrator/);
    assert.doesNotMatch(section, /OpenClaw routes|per-machine gateway|runs the jobs|executes the jobs/i);
  }
  assert.doesNotMatch(policy, /Omen vLLM|OpenClaw stays the runtime|external \*\*Neon\*\* in prod/);
  const active = fleetGuide.split('## Historical reference')[0];
  for (const section of [active, selected[2]]) {
    assert.match(section, /expected time to verified integration/);
    assert.match(section, /queue, provisioning, transfer, execution, validation and review/);
    assert.match(section, /Prefer owned compute when estimates are comparable/);
    assert.match(section, /qualified.*funded.*overflow/);
    assert.doesNotMatch(section, /Local execution comes first|Run qualified local work on Legion first/);
  }
  assert.match(active, /Daytona and E2B/);
  assert.match(active, /Cloudflare as backup/);
  assert.match(active, /Coolify targets/);
  assert.match(active, /no GitHub runner capacity/i);
  assert.match(active, /paused|pause and stop/i);
});

test('machine profiles preserve private ingress and separate service verification', () => {
  const { legion, omen, retired } = hostGuides;
  for (const profile of [legion, omen]) {
    assert.match(profile, /Ubuntu 26\.04\.1 LTS/);
    assert.match(profile, /Cloudflare Access/);
    assert.match(profile, /ZFS/);
    assert.match(profile, /Coolify/);
    assert.doesNotMatch(profile, /KasmVNC AI workstation|Ubuntu 25\.04/);
  }
  for (const marker of ['swarml.ink', '127.0.0.1:3100', 'paperclipai.service', 'legion-cloudflared', 'PostgreSQL']) {
    assert.ok(legion.includes(marker), marker);
  }
  for (const marker of ['kasm.megabyte.space', '127.0.0.1:14443', '127.0.0.1:6901', 'Docker', 'GPU', 'reconnect']) {
    assert.ok(omen.includes(marker), marker);
  }
  assert.match(retired, /^# Retired Ubuntu VM/);
  const record = retired.split('## Historical reference')[0];
  assert.match(record, /VM 101/);
  assert.match(record, /Proxmox QEMU inventory/);
  assert.match(record, /VM 100 running with 65,536 MiB/);
  assert.match(record, /VMs 101 and 102 were absent/);
  assert.match(retired, /Do not boot/);
  assert.match(retired, /legion-linux-workstation\.md/);
  assert.match(retired, /omen-linux-workstation\.md/);
});

test('current operator instructions do not reactivate the old scheduler', () => {
  const active = fleetGuide.split('## Historical reference')[0];
  for (const id of ['legion-linux-workstation', 'omen-linux-workstation', 'ubuntu-proxmox-primary']) {
    const profile = 'machines/' + id + '.md';
    assert.ok(read(profile).length);
    assert.ok(active.includes('https://github.com/heymegabyte/agent-skills/blob/main/' + profile));
    assert.ok(!active.includes('](../' + profile), 'machine profiles stay outside the published package');
  }
  assert.match(active, /Cloudflare Access/);
  assert.match(active, /Infisical/);
  assert.match(active, /lease/);
  assert.match(active, /\/run-the-loop/);
  assert.doesNotMatch(active, /agent-runner-\{|openclaw-gateway|ubuntu\.megabyte\.space|worker-01\.\.03/);
  assert.match(fleetGuide, /## Historical reference/);
});
