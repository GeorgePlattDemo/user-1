import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareAdvisory } from '../04-home/advisory-adapter.mjs';
import { runHelper } from '../04-home/helper.mjs';

const request = {
  providerId: 'test-agent', projectId: 'brace', revision: 'r1', purpose: 'explain-refusal',
  question: 'What information is missing?', evidence: [{ ref: 'ref-1', excerpt: 'Opening width unresolved' }],
};
const proposal = { proposals: [{ kind: 'question', text: 'Can you verify the width?', evidenceRefs: ['ref-1'] }] };
const noTools = new Proxy({}, { get() { throw Error('advisory must not invoke tools'); } });
const invoke = (input, context) => runHelper({ advisory: input }, noTools, context);
const context = adapter => ({
  adapter,
  approval: { digest: prepareAdvisory(request).digest, providerId: request.providerId, expiresAt: Date.now() + 60000 },
  isCurrent: (digest, project, revision) => digest === prepareAdvisory(request).digest && project === 'brace' && revision === 'r1',
});

test('provider-neutral preview isolates the selected evidence and returns only interpreted proposals', async () => {
  let calls = 0;
  const result = await invoke(request, context((payload, { signal }) => {
    calls++;
    assert.equal(signal.aborted, false);
    assert.deepEqual(payload, JSON.parse(prepareAdvisory(request).bytes));
    return proposal;
  }));
  assert.equal(calls, 1);
  assert.deepEqual(result, { mode: 'advisory', status: 'Interpreted', digest: prepareAdvisory(request).digest,
    proposals: proposal.proposals });
});

test('disabled by default, exact consent required, and private fields cannot be smuggled into a request', async () => {
  const ctx = context(() => assert.fail('must not call adapter'));
  assert.equal((await invoke(request)).error, 'ADAPTER_DISABLED');
  for (const patch of [{ revision: 'r2' }, { question: 'changed' }, { providerId: 'other' },
    { evidence: [{ ref: 'ref-1', excerpt: 'changed' }] }])
    assert.equal((await invoke({ ...request, ...patch }, ctx)).error, 'ADVISORY_CONSENT_REQUIRED');
  assert.equal((await invoke({ ...request, twin: {} }, ctx)).error, 'INVALID_ADVISORY_REQUEST');
  assert.equal((await invoke(request, { ...ctx, approval: null })).error, 'ADVISORY_CONSENT_REQUIRED');
  assert.equal((await invoke(request, { ...ctx, approval: { ...ctx.approval, expiresAt: 0 } })).error, 'ADVISORY_CONSENT_REQUIRED');
  assert.equal((await invoke(request, { ...ctx, isCurrent: () => false })).error, 'ADVISORY_CONSENT_REQUIRED');
  assert.equal((await runHelper({ advisory: request, tool: 'accept_node_offer' }, noTools, ctx)).error, 'INVALID_ADVISORY_REQUEST');
});

test('agent outputs cannot execute tools, claim authority or cite undisclosed evidence', async () => {
  for (const output of [
    { tool: 'accept_node_offer' },
    { proposals: Array(1) },
    { ...proposal, physicalRelease: true },
    { proposals: [{ ...proposal.proposals[0], status: 'Confirmed' }] },
    { proposals: [{ ...proposal.proposals[0], evidenceRefs: ['private-ref'] }] },
  ]) assert.equal((await invoke(request, context(() => output))).error, 'INVALID_ADVISORY_RESPONSE');
  assert.equal((await invoke(request, context(() => { throw Error('private provider error'); }))).error, 'ADAPTER_UNAVAILABLE');
});

test('withdrawal during an adapter call discards its answer', async () => {
  let current = true;
  const ctx = context(() => { current = false; return proposal; });
  ctx.isCurrent = () => current;
  assert.deepEqual(await invoke(request, ctx), { mode: 'advisory', error: 'ADVISORY_CONSENT_STALE', proposals: [] });
});

test('slow adapter is aborted and yields no proposal', async () => {
  let signal;
  const result = await invoke(request, context((_, options) => {
    signal = options.signal;
    return new Promise(() => {});
  }));
  assert.equal(signal.aborted, true);
  assert.deepEqual(result, { mode: 'advisory', error: 'ADAPTER_UNAVAILABLE', proposals: [] });
});
