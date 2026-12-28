// Dependency-free subset used by the repository's standalone contract checks.

type Schema = Record<string, unknown>;
type Rule = Schema | boolean;

export function isRecordedInstant(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const [, year, month, day] = match.map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= days[month - 1];
}

function matchesType(type: string, value: unknown): boolean {
  switch (type) {
    case 'array': return Array.isArray(value);
    case 'object': return value !== null && typeof value === 'object' && !Array.isArray(value);
    case 'integer': return Number.isInteger(value);
    case 'number': return Number.isFinite(value);
    case 'null': return value === null;
    case 'boolean':
    case 'string': return typeof value === type;
    default: return false;
  }
}

// JSON numbers have one zero, including inside arrays and object values.
function jsonEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => jsonEqual(v, b[i]));
  }
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key =>
    Object.hasOwn(b, key) && jsonEqual((a as Schema)[key], (b as Schema)[key]));
}

function decimalParts(value: number): [bigint, number] {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  return [BigInt(whole + fraction), Number(exponent) - fraction.length];
}

function isMultiple(value: number, divisor: number): boolean {
  if (!Number.isFinite(value) || !Number.isFinite(divisor) || divisor <= 0) return false;
  const [a, x] = decimalParts(value);
  const [b, y] = decimalParts(divisor);
  const scale = Math.min(x, y);
  return (a * 10n ** BigInt(x - scale)) % (b * 10n ** BigInt(y - scale)) === 0n;
}

interface Resource {
  root: Rule;
  uri: string;
  anchors: Map<string, Schema>;
}

// Index only schema positions. Data in const, examples or defaults cannot register an ID.
function localResources(root: Rule) {
  const resources = new Map<string, Resource>();
  const owners = new Map<Schema, Resource>();
  function index(rule: Rule, parent?: Resource) {
    if (typeof rule === 'boolean' || !rule || typeof rule !== 'object') return;
    let resource = parent;
    if (!resource || typeof rule.$id === 'string') {
      const identifier = new URL(typeof rule.$id === 'string' ? rule.$id : '', parent?.uri ?? 'https://schema.invalid/');
      if (identifier.hash) throw new Error('Invalid schema identifier');
      identifier.hash = '';
      const uri = identifier.href;
      if (resources.has(uri)) throw new Error('Duplicate schema resource');
      resource = { root: rule, uri, anchors: new Map() };
      resources.set(uri, resource);
    }
    owners.set(rule, resource);
    for (const name of [rule.$anchor, rule.$dynamicAnchor]) {
      if (typeof name !== 'string') continue;
      if (resource.anchors.has(name)) throw new Error('Duplicate schema anchor');
      resource.anchors.set(name, rule);
    }
    for (const key of ['$defs', 'definitions', 'properties', 'patternProperties', 'dependentSchemas']) {
      for (const sub of Object.values((rule[key] ?? {}) as Record<string, Rule>)) index(sub, resource);
    }
    for (const key of ['allOf', 'anyOf', 'oneOf', 'prefixItems']) {
      if (Array.isArray(rule[key])) for (const sub of rule[key]) index(sub, resource);
    }
    for (const key of ['items', 'contains', 'additionalProperties', 'propertyNames', 'if', 'then', 'else',
      'not', 'unevaluatedItems', 'unevaluatedProperties']) index(rule[key] as Rule, resource);
  }
  index(root);
  return { resources, owners };
}

function pointer(root: Rule, fragment: string): Rule | undefined {
  if (!fragment) return root;
  let current: unknown = root;
  for (const segment of fragment.slice(1).split('/')) {
    if (/~(?![01])/.test(segment)) return;
    const key = segment.replace(/~1/g, '/').replace(/~0/g, '~');
    if (!current || typeof current !== 'object' || !Object.hasOwn(current, key)) return;
    current = (current as Schema)[key];
  }
  if (typeof current === 'boolean' || matchesType('object', current)) return current as Rule;
}

export function validateSchemaInstance(root: Rule, value: unknown): string[] {
  const errors: string[] = [];
  const referenceErrors: string[] = [];
  const scopes: Resource[] = [];
  const active = new Map<Rule, Set<string>>();
  let registry: ReturnType<typeof localResources>;
  try {
    registry = localResources(root);
  } catch {
    return ['$: invalid schema resource or anchor'];
  }
  function resolve(ref: string, dynamic: boolean): Rule | undefined {
    try {
      const url = new URL(ref, scopes.at(-1)?.uri);
      const fragment = decodeURIComponent(url.hash.slice(1));
      url.hash = '';
      const resource = registry.resources.get(url.href);
      if (!resource) return;
      if (!fragment || fragment.startsWith('/')) return pointer(resource.root, fragment);
      const target = resource.anchors.get(fragment);
      if (dynamic && target?.$dynamicAnchor === fragment) {
        for (const scope of scopes) {
          const match = scope.anchors.get(fragment);
          if (match?.$dynamicAnchor === fragment) return match;
        }
      }
      return target;
    } catch {
      return;
    }
  }
  type Coverage = Set<string | number>;
  function accepts(rule: Rule, subject: unknown, path: string, parent?: Coverage): boolean {
    const before = errors.length;
    walk(rule, subject, path, parent);
    const valid = errors.length === before;
    errors.length = before;
    return valid;
  }
  function walk(schema: Rule, subject: unknown, path: string, parent?: Coverage): void {
    if (typeof schema === 'boolean') {
      if (!schema) errors.push(`${path}: disallowed`);
      return;
    }
    const resource = registry.owners.get(schema);
    const push = resource && resource !== scopes.at(-1);
    if (push) scopes.push(resource);
    evaluate(schema, subject, path, parent);
    if (push) scopes.pop();
  }
  function evaluate(schema: Schema, subject: unknown, path: string, parent?: Coverage) {
    // Only sibling applicators at this instance location can contribute coverage.
    const start = errors.length;
    const covered = parent || schema.unevaluatedProperties !== undefined || schema.unevaluatedItems !== undefined
      ? new Set<string | number>() : undefined;
    for (const keyword of ['$ref', '$dynamicRef']) {
      const ref = schema[keyword];
      if (typeof ref !== 'string') continue;
      const target = resolve(ref, keyword === '$dynamicRef');
      if (target === undefined) {
        referenceErrors.push(`${path}: unresolved ${ref}`);
        continue;
      }
      const locations = active.get(target) ?? new Set<string>();
      if (locations.has(path)) {
        referenceErrors.push(`${path}: circular schema reference`);
        continue;
      }
      active.set(target, locations);
      locations.add(path);
      walk(target, subject, path, covered);
      locations.delete(path);
    }
    if (Object.hasOwn(schema, 'const') && !jsonEqual(subject, schema.const)) errors.push(`${path}: const`);
    if (Array.isArray(schema.enum) && !schema.enum.some(item => jsonEqual(subject, item))) errors.push(`${path}: enum`);
    if (schema.type !== undefined) {
      const types = Array.isArray(schema.type) ? schema.type : [schema.type];
      if (!types.some(type => matchesType(type, subject))) {
        errors.push(`${path}: type ${types.join('|')}`);
        return;
      }
    }
    if (schema.if !== undefined) {
      const branch = accepts(schema.if as Rule, subject, path, covered) ? schema.then : schema.else;
      if (branch !== undefined) walk(branch as Rule, subject, path, covered);
    }
    for (const rule of (schema.allOf ?? []) as Rule[]) walk(rule, subject, path, covered);
    for (const keyword of ['anyOf', 'oneOf'] as const) {
      const rules = schema[keyword];
      if (!Array.isArray(rules)) continue;
      let matches = 0;
      for (const rule of rules) {
        if (!accepts(rule, subject, path, covered)) continue;
        matches++;
        if (keyword === 'anyOf' ? !covered : matches > 1) break;
      }
      if (!matches || (keyword === 'oneOf' && matches !== 1)) errors.push(`${path}: ${keyword}`);
    }
    if (schema.not !== undefined && accepts(schema.not as Rule, subject, path)) errors.push(`${path}: not`);
    if (matchesType('object', subject)) {
      const record = subject as Schema;
      const properties = (schema.properties ?? {}) as Record<string, Rule>;
      const keys = Object.keys(record);
      if (typeof schema.minProperties === 'number' && keys.length < schema.minProperties) errors.push(`${path}: minProperties`);
      if (typeof schema.maxProperties === 'number' && keys.length > schema.maxProperties) errors.push(`${path}: maxProperties`);
      const patterns = Object.entries((schema.patternProperties ?? {}) as Record<string, Rule>)
        .map(([pattern, rule]) => ({ regex: new RegExp(pattern, 'u'), rule }));
      for (const key of (schema.required ?? []) as string[]) if (!Object.hasOwn(record, key)) errors.push(`${path}.${key}: required`);
      for (const [trigger, fields] of Object.entries((schema.dependentRequired ?? {}) as Record<string, string[]>)) {
        if (!Object.hasOwn(record, trigger)) continue;
        for (const field of fields) if (!Object.hasOwn(record, field)) errors.push(`${path}.${field}: required by ${trigger}`);
      }
      for (const [trigger, rule] of Object.entries((schema.dependentSchemas ?? {}) as Record<string, Rule>)) {
        if (Object.hasOwn(record, trigger)) walk(rule, subject, path, covered);
      }
      for (const key of keys) {
        const child = `${path}.${key}`;
        if (schema.propertyNames !== undefined) walk(schema.propertyNames as Rule, key, child);
        let matched = Object.hasOwn(properties, key);
        if (matched) walk(properties[key], record[key], child);
        for (const { regex, rule } of patterns) {
          if (!regex.test(key)) continue;
          matched = true;
          walk(rule, record[key], child);
        }
        if (matched || schema.additionalProperties !== undefined) covered?.add(key);
        if (matched) continue;
        if (schema.additionalProperties === false) errors.push(`${child}: additional property`);
        else if (schema.additionalProperties !== undefined) walk(schema.additionalProperties as Rule, record[key], child);
      }
      if (schema.unevaluatedProperties !== undefined) {
        for (const key of keys) {
          if (covered?.has(key)) continue;
          walk(schema.unevaluatedProperties as Rule, record[key], `${path}.${key}`);
          covered?.add(key);
        }
      }
    } else if (Array.isArray(subject)) {
      if (typeof schema.minItems === 'number' && subject.length < schema.minItems) errors.push(`${path}: minItems`);
      if (typeof schema.maxItems === 'number' && subject.length > schema.maxItems) errors.push(`${path}: maxItems`);
      if (schema.uniqueItems === true) {
        const primitive = subject.every(item => item === null || typeof item !== 'object');
        const duplicate = primitive ? new Set(subject).size !== subject.length :
          subject.some((item, index) => subject.slice(0, index).some(other => jsonEqual(item, other)));
        if (duplicate) errors.push(`${path}: uniqueItems`);
      }
      if (schema.contains !== undefined) {
        let matches = 0;
        for (const [index, item] of subject.entries()) {
          if (accepts(schema.contains as Rule, item, `${path}[${index}]`)) {
            matches++;
            covered?.add(index);
          }
        }
        const minimum = typeof schema.minContains === 'number' ? schema.minContains : 1;
        if (matches < minimum || (typeof schema.maxContains === 'number' && matches > schema.maxContains)) {
          errors.push(`${path}: contains matched ${matches} items`);
        }
      }
      const prefix = Array.isArray(schema.prefixItems) ? schema.prefixItems : [];
      if (prefix.length || schema.items !== undefined || schema.unevaluatedItems !== undefined) {
        for (const [index, item] of subject.entries()) {
          let rule = index < prefix.length ? prefix[index] : schema.items;
          if (rule === undefined && !covered?.has(index)) rule = schema.unevaluatedItems;
          if (rule !== undefined) {
            walk(rule, item, `${path}[${index}]`);
            covered?.add(index);
          }
        }
      }
    } else if (typeof subject === 'string') {
      if (typeof schema.minLength === 'number' || typeof schema.maxLength === 'number') {
        const length = [...subject].length;
        if (typeof schema.minLength === 'number' && length < schema.minLength) errors.push(`${path}: minLength`);
        if (typeof schema.maxLength === 'number' && length > schema.maxLength) errors.push(`${path}: maxLength`);
      }
      if (typeof schema.pattern === 'string' && !new RegExp(schema.pattern, 'u').test(subject)) errors.push(`${path}: pattern`);
      if (schema.format === 'date-time' && !isRecordedInstant(subject)) errors.push(`${path}: date-time`);
    } else if (typeof subject === 'number') {
      if (typeof schema.multipleOf === 'number' && !isMultiple(subject, schema.multipleOf)) errors.push(`${path}: multipleOf`);
      if (typeof schema.exclusiveMinimum === 'number' && subject <= schema.exclusiveMinimum) errors.push(`${path}: exclusiveMinimum`);
      if (typeof schema.exclusiveMaximum === 'number' && subject >= schema.exclusiveMaximum) errors.push(`${path}: exclusiveMaximum`);
      if (typeof schema.minimum === 'number' && subject < schema.minimum) errors.push(`${path}: minimum`);
      if (typeof schema.maximum === 'number' && subject > schema.maximum) errors.push(`${path}: maximum`);
    }
    if (parent && covered && errors.length === start) {
      for (const key of covered) parent.add(key);
    }
  }
  walk(root, value, '$');
  return [...referenceErrors, ...errors];
}
