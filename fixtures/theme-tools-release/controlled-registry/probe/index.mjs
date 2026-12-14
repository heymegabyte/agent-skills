import { readFileSync } from 'node:fs';

const { name, version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export function describeConsumer(consumer) {
  return { name, version, consumer: consumer.trim().toLowerCase() };
}
