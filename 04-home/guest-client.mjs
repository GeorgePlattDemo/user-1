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
  helper.hidden = false;
  helper.innerHTML = helperHtml(next);
  const actions = actionsFor(next.answer);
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
  const response = await fetch("/guest/decide", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input: payload.input, answer: payload.answer, action }),
  });
  const recorded = agreement.querySelector("#recorded");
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

$("kind").addEventListener("change", () => {
  const braces = $("kind").value === "braces";
  $("length-label").hidden = !braces;
  $("top-label").hidden = braces;
  $("species-label").hidden = braces;
});

$("play").addEventListener("submit", async event => {
  event.preventDefault();
  const kind = $("kind").value;
  const play = kind === "braces"
    ? { kind, lengthIn: Number($("lengthIn").value) }
    : { kind, topIn: Number($("topIn").value), species: $("species").value };
  consequence.innerHTML = "<p>Asking the yard…</p>";
  helper.hidden = true;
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
  show(body);
});
