import { actionsFor, consequenceHtml, helperHtml } from "./guest-view.mjs";

const $ = id => document.getElementById(id);
const consequence = $("consequence");
const helper = $("helper");
const agreement = $("agreement");
let payload = null;

const label = action => action === "accept-budget" ? "Record this modeled budget"
  : action === "agree-both-spots-customer-work" ? "Agree the remaining work stays with me"
  : action === "acknowledge" ? "Acknowledge the hold" : "Decline";

function show(next) {
  payload = next;
  consequence.innerHTML = consequenceHtml(next);
  const evidence = consequence.querySelector("details");
  if (next.answer && evidence) {
    const raw = evidence.querySelector("pre");
    for (const line of consequence.querySelectorAll(":scope > p.mono")) raw.before(line);
    evidence.querySelector("summary").textContent = "Request and raw JSON";
  }
  $("guidance").hidden = false;
  helper.innerHTML = helperHtml(next);
  const actions = actionsFor(next.answer);
  $("keep").hidden = !actions.length;
  if (actions.length) {
    const shelves = $("kind").value === "alcove";
    $("reuse").textContent = shelves
      ? `Keep your proposed ${$("topIn").value} in shelf height with your room measurements. You can use the same record for a window seat or a repair.`
      : "Keep your brace length and project notes together. You can refer to them when you repair or rebuild the same piece.";
    $("note").href = "../index.html#" + (shelves ? "shelf" : "idea");
    $("note").textContent = shelves ? "Enter shelf height manually" : "Enter a project note";
  }
  consequence.focus({ preventScroll: true });
  if (matchMedia("(max-width: 760px)").matches) consequence.scrollIntoView();
  if (!actions.length) {
    agreement.hidden = true;
    agreement.replaceChildren();
    return;
  }
  agreement.hidden = false;
  agreement.innerHTML = "<h2>Your call</h2>" +
    (next.answer.status === "PARTIAL_OFFER"
      ? '<label class="check"><input id="agree" type="checkbox"> I agree the unfinished work named above stays with me.</label>'
      : "") +
    '<div class="tools"></div><p id="recorded" role="status"></p>';
  const tools = agreement.querySelector(".tools");
  for (const action of actions) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = action;
    button.textContent = label(action);
    if (action === "agree-both-spots-customer-work") button.disabled = true;
    if (action === "accept-budget") button.className = "primary";
    button.addEventListener("click", () => decide(action, button));
    tools.append(button);
  }
  agreement.querySelector("#agree")?.addEventListener("change", event => {
    agreement.querySelector('[data-action="agree-both-spots-customer-work"]').disabled = !event.target.checked;
  });
}

async function decide(action, button) {
  button.disabled = true;
  const recorded = agreement.querySelector("#recorded");
  const response = await fetch("/guest/decide", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input: payload.input, answer: payload.answer, action }),
  });
  if (!recorded.isConnected) return;
  if (!response.ok) {
    recorded.textContent = response.status === 409 ? "Decision blocked. No package." : "Not recorded.";
    button.disabled = action !== "agree-both-spots-customer-work" || agreement.querySelector("#agree")?.checked;
    return;
  }
  const body = await response.json();
  recorded.textContent = "Recorded: " + body.decision.action + ". No order.";
  const link = document.createElement("a");
  link.className = "action";
  link.download = "guest-package.json";
  link.href = URL.createObjectURL(new Blob([JSON.stringify(body.packet, null, 2) + "\n"], { type: "application/json" }));
  link.textContent = "Download the modeled package";
  recorded.after(link);
}

function projectFields() {
  const braces = $("kind").value === "braces";
  $("length-label").hidden = !braces;
  $("top-label").hidden = braces;
  $("species-label").hidden = braces;
  $("lengthIn").disabled = !braces;
  $("topIn").disabled = braces;
  $("scope").textContent = braces
    ? "Two 2×4 braces with parallel 30° face miters and a centered spot on each piece. Set the finished length."
    : "Five shelves in a 72 in high × 45½ in wide × 14 in deep alcove. Set the top shelf between 46 and 71 inches and choose the wood.";
}
if (location.hash === "#alcove") $("kind").value = "alcove";
projectFields();
$("kind").addEventListener("change", projectFields);
$("play").addEventListener("input", () => {
  payload = null;
  consequence.textContent = "Ask the yard for an answer to these specifications.";
  $("guidance").hidden = agreement.hidden = $("keep").hidden = true;
  agreement.replaceChildren();
});

$("play").addEventListener("submit", async event => {
  event.preventDefault();
  const kind = $("kind").value;
  const play = kind === "braces"
    ? { kind, lengthIn: Number($("lengthIn").value) }
    : { kind, topIn: Number($("topIn").value), species: $("species").value };
  agreement.replaceChildren();
  $("play").inert = true;
  $("keep").hidden = true;
  consequence.innerHTML = "<p>Asking the yard…</p>";
  $("guidance").hidden = true;
  agreement.hidden = true;
  let body;
  try {
    const response = await fetch("/guest/play", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(play),
    });
    body = await response.json();
  } catch {
    body = { status: "UNRESOLVED", reason: "No verified Store answer. Retry this revision." };
  }
  $("play").inert = false;
  show(body);
});
