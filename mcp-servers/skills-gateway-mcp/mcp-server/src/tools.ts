/**
 * tools.ts — the 3 meta-tool definitions, each with a Zod input schema.
 *
 * Keeping the definitions in one module lets the validator, the server, and the
 * token-budget measurement share a single source of truth for what a client pays
 * to call the gateway.
 *
 * @module
 */
import { z } from 'zod';
import type { EntryKind } from './index-builder.js';

const nonblank = z.string().min(1).regex(/\S/, 'Expected nonblank text');
const textField = { type: 'string', minLength: 1, pattern: '\\S' } as const;
const CURSOR_LIMIT = 64;
const SECTION_LIMIT = 20;

const SearchSkillsInputSchema = z
  .object({
    query: nonblank
      .describe('What capability you need, in words. Example: "stripe payments" or "deploy to workers".'),
    kind: z
      .enum(['skill', 'rule', 'agent', 'command'])
      .optional()
      .describe('Restrict results to one entry kind. Omit to search all.'),
    max_results: z
      .number()
      .int()
      .min(1)
      .max(25)
      .optional()
      .describe('Maximum results to return (1-25). Defaults to 8.'),
  })
  .strict();

const LoadSkillInputSchema = z
  .object({
    name: nonblank.describe('Exact indexed path or entry name from a search_skills result.'),
    cursor: nonblank.max(CURSOR_LIMIT).optional(),
    sections: z
      .array(nonblank)
      .max(SECTION_LIMIT)
      .optional()
      .describe('Return only these heading sections (case-insensitive). Omit for the full file.'),
  })
  .strict();

const FindRuleInputSchema = z
  .object({
    topic: nonblank
      .describe('Topic or scenario that needs an authoritative rule. Example: "feature flags".'),
    max_results: z
      .number()
      .int()
      .min(1)
      .max(10)
      .optional()
      .describe('Maximum rules to return (1-10). Defaults to 3.'),
  })
  .strict();

export { SearchSkillsInputSchema, LoadSkillInputSchema, FindRuleInputSchema };

export type SearchSkillsInput = z.infer<typeof SearchSkillsInputSchema>;
export type LoadSkillInput = z.infer<typeof LoadSkillInputSchema>;
export type FindRuleInput = z.infer<typeof FindRuleInputSchema>;

export const TOOL_DEFINITIONS = [
  {
    name: 'search_skills',
    description:
      'Search every skill, rule, agent, and command by rank. Start here to discover what exists. Each hit shows a short summary and the exact name to pass to load_skill.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { ...textField, description: 'What capability you need, in words.' },
        kind: { type: 'string', enum: ['skill', 'rule', 'agent', 'command'], description: 'Restrict to one entry kind.' },
        max_results: { type: 'integer', minimum: 1, maximum: 25, description: 'Maximum results (1-25, default 8).' },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'load_skill',
    description:
      'Load Markdown by exact name or indexed path. Use the path shown by search_skills for duplicate names. Pass sections to load only the headings you need.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { ...textField, description: 'Exact indexed path or entry name from search_skills.' },
        cursor: { ...textField, maxLength: CURSOR_LIMIT, description: 'Continue with nextCursor or next_cursor and the same inputs.' },
        sections: { type: 'array', items: textField, maxItems: SECTION_LIMIT, description: 'Optional headings to return.' },
      },
      required: ['name'],
      additionalProperties: false,
    },
  },
  {
    name: 'find_rule',
    description:
      'Return the authoritative rule text for a topic. Use this when you need to know the rule for X. Results include the rule body (truncated when long).',
    inputSchema: {
      type: 'object',
      properties: {
        topic: { ...textField, description: 'Topic or scenario that needs a rule.' },
        max_results: { type: 'integer', minimum: 1, maximum: 10, description: 'Maximum rules (1-10, default 3).' },
      },
      required: ['topic'],
      additionalProperties: false,
    },
  },
] as const;

export const TOOL_KINDS: readonly EntryKind[] = ['skill', 'rule', 'agent', 'command'];
