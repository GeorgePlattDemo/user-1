// Guest play builds the same confirmed definition the owner CLI would.
// It does not price, and it does not write a home record.
import { randomUUID } from 'node:crypto';
import { braces, confirmed, hash, legalDecision, validate, verifySubmission, workPacket } from './wood-contract.mjs';
import { alcove } from './alcove.mjs';

function playKeys(play) {
  if (!play || typeof play !== 'object' || Array.isArray(play)) throw Error('Guest play is braces or alcove only');
  return Object.keys(play).sort().join(',');
}

export function guestInput(play, date = new Date().toISOString()) {
  const jobId = randomUUID();
  const revision = 'r1';
  const keys = playKeys(play);
  let definition;
  if (play.kind === 'braces' && keys === 'kind,lengthIn') definition = braces(jobId, revision, play.lengthIn);
  else if (play.kind === 'alcove' && keys === 'kind,species,topIn') definition = alcove(jobId, revision, play.topIn, play.species);
  else throw Error('Guest play is braces or alcove only');
  const input = confirmed(definition, null, date);
  verifySubmission(input);
  return input;
}

export function guestDecision(input, answer, action, date = new Date().toISOString()) {
  verifySubmission(input);
  validate(input, answer);
  if (!legalDecision(answer, action)) {
    const error = Error('Decision blocked');
    error.statusCode = 409;
    throw error;
  }
  return {
    revision: input.definition.manifest.revision, action,
    answerHash: hash(answer), requestHash: hash(input), at: date, owner: 'Guest',
    agreedCustomerWork: action === 'agree-both-spots-customer-work' ? answer.unfinished : [],
  };
}

export function guestPacket(input, answer, action, date) {
  return workPacket(input, answer, guestDecision(input, answer, action, date));
}
