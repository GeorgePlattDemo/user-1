// Intake helper. Prices, stock and species come only from tool results.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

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
  const accept = lower.match(/\baccept\b(?:\s+([a-z0-9-]+))?/);
  if (accept) return { tool: 'accept_node_offer', args: {} };
  const room = text.match(/room\s+(room-[a-z0-9-]+)\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)/i);
  if (room) return { tool: 'update_home_measurement', args: { room: { id: room[1], name: room[1], lengthIn: Number(room[2]), widthIn: Number(room[3]), heightIn: Number(room[4]) } } };
  const opening = text.match(/opening\s+([WD]-\d{3})\s+(room-[a-z0-9-]+)\s+(window|door)\s+([0-9.]+)\s+([0-9.]+)/i);
  if (opening) return { tool: 'update_home_measurement', args: { opening: { id: opening[1], roomId: opening[2], kind: opening[3].toLowerCase(), widthIn: Number(opening[4]), heightIn: Number(opening[5]), sillHeightIn: 0 } } };
  if (/\broom\b/.test(lower)) return { tool: null, reply: 'Room edit: room room-hall 120 48 96' };
  return { tool: null, reply: 'No matching intake action. Use load, validate, quote, accept yard-service, export, or a room measurement.' };
}

async function callTool(name, args, tools) {
  if (!toolNames.includes(name) || typeof tools[name] !== 'function') {
    const error = new Error('UNKNOWN_TOOL');
    error.expose = true;
    throw error;
  }
  return tools[name](args || {});
}

async function llmRound(message, baseline, tools, key) {
  const url = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '') + '/chat/completions';
  const spec = toolNames.map((name) => ({
    type: 'function',
    function: {
      name,
      description: name + '. Do not invent prices, stock, or species. Call this tool.',
      parameters: { type: 'object', additionalProperties: true },
    },
  }));
  const messages = [
    { role: 'system', content: baseline.rules.join('\n') + '\n\nSkill baseline ' + baseline.digest + '\n' + baseline.skill.slice(0, 4000) },
    { role: 'user', content: String(message).slice(0, 2000) },
  ];
  const called = [];
  for (let round = 0; round < 2; round++) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
      body: JSON.stringify({ model: process.env.LLM_MODEL || 'gpt-4o-mini', messages, tools: spec, temperature: 0 }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('LLM_HTTP_' + response.status);
    const payload = await response.json();
    const choice = payload.choices?.[0]?.message;
    if (!choice) throw new Error('LLM_EMPTY');
    messages.push(choice);
    const calls = choice.tool_calls || [];
    if (!calls.length) {
      let content = choice.content || '';
      if (called.length === 0 && /\$\s?\d/.test(content)) content = 'Price refused. No store tool was called.';
      return { mode: 'llm', baseline: publicBaseline(baseline), tool: called.at(-1)?.tool || null, called, reply: content, result: called.at(-1)?.result || null };
    }
    for (const call of calls) {
      const name = call.function?.name;
      let args = {};
      try { args = JSON.parse(call.function?.arguments || '{}'); } catch { args = {}; }
      const result = await callTool(name, args, tools);
      called.push({ tool: name, result });
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result).slice(0, 12000) });
    }
  }
  return { mode: 'llm', baseline: publicBaseline(baseline), called, tool: called.at(-1)?.tool || null, result: called.at(-1)?.result || null, reply: 'Tool results are the only figures.' };
}

export async function runHelper(input, tools) {
  const baseline = loadBaseline();
  if (input?.tool) {
    const result = await callTool(input.tool, input.args, tools);
    return { mode: 'tool', baseline: publicBaseline(baseline), tool: input.tool, result };
  }
  const key = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
  if (key && input?.message) {
    try { return await llmRound(input.message, baseline, tools, key); }
    catch (error) {
      const fallback = await runFallback(input.message, tools, baseline);
      return { ...fallback, llmError: error.message };
    }
  }
  return runFallback(input?.message, tools, baseline);
}

async function runFallback(message, tools, baseline) {
  const plan = interpret(message);
  if (!plan.tool) return { mode: 'fallback', baseline: publicBaseline(baseline), reply: plan.reply, result: null };
  const result = await callTool(plan.tool, plan.args, tools);
  return { mode: 'fallback', baseline: publicBaseline(baseline), tool: plan.tool, result, reply: result?.ask || plan.tool };
}
