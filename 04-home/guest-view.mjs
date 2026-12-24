// Render a yard payload. No price is computed here.
const named = { "&": "amp", "<": "lt", ">": "gt", '"': "quot", "'": "#39" };
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => "&" + named[ch] + ";");

export function money(cents) {
  if (!Number.isSafeInteger(cents)) return null;
  const sign = cents < 0 ? "-" : "";
  const amount = Math.abs(cents);
  return sign + "$" + Math.trunc(amount / 100) + "." + String(amount % 100).padStart(2, "0");
}

export function pointedFact(input) {
  const demand = input?.definition?.demand;
  if (!demand) return "No definition was sent.";
  if (demand.parts) {
    const part = demand.parts[0];
    return "Two braces, " + part.lengthIn + " in, " + demand.materialDemand.species +
      ". Centered spots at " + part.features[0].xIn + " in.";
  }
  const group = demand.cutPackages[0];
  return "Alcove, " + group.material.species + ", top elevation " +
    group.parts[0].spots.at(-1).xIn + " in from the base.";
}

export function actionsFor(answer) {
  if (!answer?.schema) return [];
  if (answer.status === "SUPPORTABLE") return ["accept-budget", "decline"];
  if (answer.status === "PARTIAL_OFFER") return ["agree-both-spots-customer-work", "decline"];
  if (["REFUSED", "UNAVAILABLE", "UNRESOLVED"].includes(answer.status) && answer.code) return ["acknowledge", "decline"];
  return [];
}

export function consequenceHtml(payload) {
  const answer = payload?.answer;
  if (!answer) {
    const reason = payload?.reason || "No yard answer yet.";
    return '<p class="status-chip" data-status="Unknown">Unresolved</p><p>' + esc(reason) +
      '</p><details><summary>Show raw JSON</summary><pre class="mono">' + esc(JSON.stringify(payload, null, 2)) + "</pre></details>";
  }
  const marks = [answer.status, answer.priceBasis, answer.simulated ? "simulated" : ""].filter(Boolean);
  let html = '<p class="status-chip" data-status="Unknown">' + esc(marks.join(" · ")) + "</p>";
  if (answer.budget && Number.isSafeInteger(answer.budget.totalCents)) {
    html += '<p class="consequence">' + esc(money(answer.budget.totalCents)) + "</p>";
    html += "<p>MODELED · simulated · not an order</p>";
  }
  if (answer.requestHash) html += '<p class="mono">Request ' + esc(answer.requestHash) + "</p>";
  if (answer.revision) html += "<p>Revision " + esc(answer.revision) + "</p>";
  if (answer.code) {
    html += '<div class="refusal" role="region" aria-label="Refusal"><p class="mono">' + esc(answer.code) +
      "</p><p>" + esc(answer.explanation || "Unknown — empty means the answer has not been supplied.") +
      "</p><p>" + esc(answer.remedy || "Unknown — empty means the answer has not been supplied.") + "</p></div>";
  }
  if (Array.isArray(answer.unfinished) && answer.unfinished.length) {
    html += "<ul>" + answer.unfinished.map(row =>
      "<li>" + esc(row.partId) + " · " + esc(row.feature?.featureId) + " · " + esc(row.responsible) + " · " + esc(row.task) + "</li>").join("") + "</ul>";
  }
  html += '<details><summary>Show raw JSON</summary><pre class="mono">' + esc(JSON.stringify(payload, null, 2)) + "</pre></details>";
  return html;
}

export function helperHtml(payload) {
  const answer = payload?.answer;
  let html = '<p class="status-chip" data-status="Interpreted">Interpreted</p>';
  html += "<p>" + esc(pointedFact(payload?.input)) + "</p>";
  if (answer?.code) {
    html += "<p>" + esc(answer.code) + ". " + esc(answer.explanation || "") + "</p>";
    if (answer.remedy) html += "<p>" + esc(answer.remedy) + "</p>";
  } else if (answer?.status) html += "<p>The yard status is " + esc(answer.status) + ". This note does not add a price.</p>";
  else html += "<p>" + esc(payload?.reason || "No verified Store answer.") + "</p>";
  return html;
}
