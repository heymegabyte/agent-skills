// Dependency-free subset used by the repository's standalone contract checks.
import { isDeepStrictEqual } from 'node:util';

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

function localReference(root: Schema, ref: string): Rule | undefined {
  if (!ref.startsWith('#/')) return;
  let current: unknown = root;
  for (const segment of ref.slice(2).split('/')) {
    const key = decodeURIComponent(segment).replace(/~1/g, '/').replace(/~0/g, '~');
    if (!current || typeof current !== 'object' || !Object.hasOwn(current, key)) return;
    current = (current as Schema)[key];
  }
  if (typeof current === 'boolean' || matchesType('object', current)) return current as Rule;
}

export function validateSchemaInstance(root: Schema, value: unknown): string[] {
  const errors: string[] = [];
  const walk = (schema: Rule, subject: unknown, path: string): void => {
    if (typeof schema === 'boolean') {
      if (!schema) errors.push(`${path}: disallowed`);
      return;
    }
    if (typeof schema.$ref === 'string') {
      const target = localReference(root, schema.$ref);
      if (target === undefined) errors.push(`${path}: unresolved ${schema.$ref}`);
      else walk(target, subject, path);
    }
    if (Object.hasOwn(schema, 'const') && !isDeepStrictEqual(subject, schema.const)) errors.push(`${path}: const`);
    if (Array.isArray(schema.enum) && !schema.enum.some(item => isDeepStrictEqual(subject, item))) errors.push(`${path}: enum`);
    if (schema.type !== undefined) {
      const types = Array.isArray(schema.type) ? schema.type : [schema.type];
      if (!types.some(type => matchesType(type, subject))) {
        errors.push(`${path}: type ${types.join('|')}`);
        return;
      }
    }
    if (schema.if !== undefined) {
      const before = errors.length;
      walk(schema.if as Rule, subject, path);
      const branch = errors.length === before ? schema.then : schema.else;
      errors.length = before;
      if (branch !== undefined) walk(branch as Rule, subject, path);
    }
    for (const rule of (schema.allOf ?? []) as Rule[]) walk(rule, subject, path);
    if (matchesType('object', subject)) {
      const record = subject as Schema;
      const properties = (schema.properties ?? {}) as Record<string, Rule>;
      const keys = Object.keys(record);
      if (typeof schema.minProperties === 'number' && keys.length < schema.minProperties) errors.push(`${path}: minProperties`);
      for (const key of (schema.required ?? []) as string[]) if (!Object.hasOwn(record, key)) errors.push(`${path}.${key}: required`);
      for (const key of keys) {
        const child = `${path}.${key}`;
        if (schema.propertyNames !== undefined) walk(schema.propertyNames as Rule, key, child);
        if (Object.hasOwn(properties, key)) walk(properties[key], record[key], child);
        else if (schema.additionalProperties === false) errors.push(`${child}: additional property`);
        else if (schema.additionalProperties !== undefined) walk(schema.additionalProperties as Rule, record[key], child);
      }
    } else if (Array.isArray(subject)) {
      if (typeof schema.minItems === 'number' && subject.length < schema.minItems) errors.push(`${path}: minItems`);
      if (typeof schema.maxItems === 'number' && subject.length > schema.maxItems) errors.push(`${path}: maxItems`);
      if (schema.uniqueItems === true) {
        const primitive = subject.every(item => item === null || typeof item !== 'object');
        const duplicate = primitive ? new Set(subject).size !== subject.length :
          subject.some((item, index) => subject.slice(0, index).some(other => isDeepStrictEqual(item, other)));
        if (duplicate) errors.push(`${path}: uniqueItems`);
      }
      if (schema.contains !== undefined) {
        const before = errors.length;
        let matches = 0;
        for (const [index, item] of subject.entries()) {
          walk(schema.contains as Rule, item, `${path}[${index}]`);
          if (errors.length === before) matches++;
          errors.length = before;
        }
        const minimum = typeof schema.minContains === 'number' ? schema.minContains : 1;
        if (matches < minimum || (typeof schema.maxContains === 'number' && matches > schema.maxContains)) {
          errors.push(`${path}: contains matched ${matches} items`);
        }
      }
      if (schema.items !== undefined) subject.forEach((item, index) => walk(schema.items as Rule, item, `${path}[${index}]`));
    } else if (typeof subject === 'string') {
      if (typeof schema.minLength === 'number' && [...subject].length < schema.minLength) errors.push(`${path}: minLength`);
      if (typeof schema.pattern === 'string' && !new RegExp(schema.pattern, 'u').test(subject)) errors.push(`${path}: pattern`);
      if (schema.format === 'date-time' && !isRecordedInstant(subject)) errors.push(`${path}: date-time`);
    } else if (typeof subject === 'number') {
      if (typeof schema.minimum === 'number' && subject < schema.minimum) errors.push(`${path}: minimum`);
      if (typeof schema.maximum === 'number' && subject > schema.maximum) errors.push(`${path}: maximum`);
    }
  };
  walk(root, value, '$');
  return errors;
}
