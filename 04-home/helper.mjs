// Intake helper. Prices, stock and species come only from tool results.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runAdvisory } from './advisory-adapter.mjs';

export const toolNames = [
  'get_home_record',
  'update_home_measurement',
  'validate_configurator_spec',
  'fanout_store_quotes',
  'review_utility_bill',
  'accept_node_offer',
  'export_work_package',
];

const files = [
  '.agents/skills/stb-home-intake/SKILL.md',
  'skills/01-interior-exterior-design-fundamentals.md',
  'skills/02-carpentry-joinery.md',
  'skills/03-installers.md',
  'skills/04-windows-doors.md',
  'skills/05-siding-roofing.md',
  'skills/06-wood-species-applications.md',
];

let cached;
export function loadBaseline(root = new URL('..', import.meta.url)) {
  if (cached && cached.root === root.href) return cached;
  const docs = files.map((rel) => {
    const text = readFileSync(new URL(rel, root), 'utf8');
    return { rel, text, sha256: createHash('sha256').update(text).digest('hex') };
  });
  const digest = createHash('sha256').update(docs.map((d) => d.sha256).join('\n')).digest('hex');
  cached = {
    root: root.href,
    digest,
    files: docs.map((d) => ({ rel: d.rel, sha256: d.sha256, bytes: d.text.length })),
    skill: docs[0].text,
    rules: [
      'The homeowner holds the record. Do not infer consent.',
      'Never invent a price, a stock count, or a species substitution.',
      'Unknown measurements stay unknown.',
      'A quote preview comes only from fanout_store_quotes. The helper does not send it.',
      'Do not send a quote to every yard. If no yard was named, ask which yards.',
      'The helper does not accept a quote, disclose the home, or decide a project.',
      'A utility comparison does not diagnose a cause or buy anything.',
      'Reference-cell longitudinal profiling stays refused unless the select-profile path is active.',
    ],
  };
  return cached;
}

export function publicBaseline(baseline = loadBaseline()) {
  return { digest: baseline.digest, files: baseline.files, rules: baseline.rules, tools: toolNames };
}

export function interpret(message) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  if (!lower) return { tool: null, reply: 'Say load, room, opening, validate, quote, accept, or export.' };
  if (/\b(load|greensboro|home record|get_home)\b/.test(lower)) return { tool: 'get_home_record', args: {} };
  if (/\bvalidate\b/.test(lower)) return { tool: 'validate_configurator_spec', args: {} };
  if (/\b(bill|utility|kwh|meter)\b/.test(lower)) return { tool: 'review_utility_bill', args: {} };
  if (/\b(quote|compare|fanout|fan-out|stores)\b/.test(lower)) {
    const named = [...new Set([...text.matchAll(/\byard-[a-z0-9-]+\b/gi)].map((match) => match[0]))];
    return { tool: 'fanout_store_quotes', args: named.length ? { targetNodeIds: named } : {} };
  }
  if (/\bexport\b/.test(lower)) return { tool: 'export_work_package', args: {} };
  const accept = /\baccept\b/.test(lower);
  if (accept) return { tool: 'accept_node_offer', args: {} };
  if (/\b(room|opening)\b/.test(lower)) return { tool: 'update_home_measurement', args: {} };
  return { tool: null, reply: 'No matching intake action. Use load, validate, quote, accept yard-service, export, or a room measurement.' };
}

async function callTool(name, args, tools) {
  if (!toolNames.includes(name) || typeof tools[name] !== 'function') {
    throw Object.assign(new Error('UNKNOWN_TOOL'), { expose:true });
  }
  return tools[name](args || {});
}

export async function runHelper(input, tools, advisoryContext) {
  if (input && Object.hasOwn(input, 'advisory')) {
    if (Object.keys(input).length !== 1) return { mode: 'advisory', error: 'INVALID_ADVISORY_REQUEST', proposals: [] };
    return runAdvisory(input.advisory, advisoryContext);
  }
  const baseline = loadBaseline();
  if (input?.tool) {
    const result = await callTool(input.tool, input.args, tools);
    return { mode: 'tool', baseline: publicBaseline(baseline), tool: input.tool, result };
  }
  return runFallback(input?.message, tools, baseline);
}

async function runFallback(message, tools, baseline) {
  const plan = interpret(message);
  if (!plan.tool) return { mode: 'fallback', baseline: publicBaseline(baseline), reply: plan.reply, result: null };
  const result = await callTool(plan.tool, plan.args, tools);
  return { mode: 'fallback', baseline: publicBaseline(baseline), tool: plan.tool, result, reply: result?.ask || plan.tool };
}
