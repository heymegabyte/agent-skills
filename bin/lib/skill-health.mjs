import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { discoverSkills } from './skill-catalog.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
export function options(extra = {}) {
  const { values } = parseArgs({ options: { pack: { type: 'string', multiple: true }, ...extra } });
  if (values.pack && (values.pack.length !== 1 || !values.pack[0])) throw new Error('Expected one pack name');
  return { ...values, pack: values.pack?.[0] };
}

const projection = String.raw`
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path('bin/lib').resolve()))
from pack_contract import pack_members
from skill_metadata import parse_skill
packs = pack_members()
def fail(message):
    raise ValueError(message)
def details(path):
    fields, _ = parse_skill(path, path.read_text(encoding='utf-8'), fail)
    actual = sorted(name for name, members in packs.items() if path.parent.name in members)
    score = 2  # discoverSkills requires name and description
    score += bool(fields.get('metadata', {}).get('version', '').strip())
    score += bool(fields.get('triggers') or fields.get('when_to_use'))
    score += bool(fields.get('paths') or fields.get('pack') in actual)
    return dict(metadataScore=score, packs=actual)
print(json.dumps(dict(packs={name: sorted(ids) for name, ids in packs.items()},
                      details=[details(Path(path)) for path in sys.argv[1:]])))
`;

export function inventory(pack, { graphOnly = false } = {}) {
  const skills = graphOnly ? [] : discoverSkills(root);
  const data = JSON.parse(execFileSync('python3', ['-B', '-c', projection, ...skills.map(skill => skill.path)],
    { cwd: root, encoding: 'utf8', timeout: 30000 }));
  const packs = new Map(Object.entries(data.packs));
  if (pack !== undefined && !packs.has(pack)) throw new Error('Unknown pack: ' + pack);
  const rows = skills.map((skill, i) => ({ ...skill, ...data.details[i] }))
    .filter(skill => pack === undefined || skill.packs.includes(pack));
  return { skills: rows, packs: pack === undefined ? packs : new Map([[pack, packs.get(pack)]]) };
}

export function bodyEvidence(body) {
  const prose = [];
  let fence = '';
  let examples = 0;
  for (const line of body.split(/\r?\n/)) {
    if (fence) {
      const closing = /^ {0,3}([\x60~]+)[ \t]*$/.exec(line);
      if (closing && closing[1].startsWith(fence) && [...closing[1]].every(ch => ch === fence[0])) {
        examples++;
        fence = '';
      }
      continue;
    }
    const opening = /^ {0,3}(\x60{3,}|~{3,})/.exec(line);
    if (opening) fence = opening[1];
    else prose.push(line);
  }
  const text = prose.join('\n');
  const markers = prose.filter(line => /^ {0,3}<!--[ \t]*budget:/.test(line));
  const match = markers.length === 1 && /^ {0,3}<!--[ \t]*budget:[ \t]*~([1-9]\d*)[ \t]*-->[ \t]*$/.exec(markers[0]);
  return { text, examples, budget: match ? BigInt(match[1]) : null, invalid: markers.length > 0 && !match };
}
