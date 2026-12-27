const headers = { "content-type": "application/json" };

export function checkedYardIds(inputs) {
  return inputs.filter((input) => input.checked).map((input) => input.value);
}

export function yardChoiceText(error) {
  return error === "TARGET_YARDS_REQUIRED" ? "Choose at least one yard. Nothing was sent." : "";
}

export function yardControl(yard) {
  return { type: "checkbox", checked: false, value: yard.nodeId, label: yard.displayName || yard.nodeId };
}

export function summarizeIntake(result) {
  const data = result?.data && typeof result.data === "object" ? result.data : {};
  const words = yardChoiceText(data.error);
  if (words) return words;
  const lines = [];
  if (result?.status) lines.push("HTTP " + result.status);
  if (data.schema) lines.push("Record " + data.schema);
  if (data.error) lines.push(String(data.error));
  if (Array.isArray(data.packageIds)) lines.push("Packages: " + data.packageIds.join(", "));
  if (Array.isArray(data.revisions)) lines.push("Revisions: " + data.revisions.map((row) => row.packageId + " " + row.revision).join(", "));
  if (Array.isArray(data.disclosedRevisions)) lines.push("Disclosed: " + data.disclosedRevisions.map((row) => row.revision).join(", "));
  if (data.expiresAt) lines.push("Preview expires " + data.expiresAt);
  if (Array.isArray(data.targetNodeIds)) lines.push("Target yards: " + (data.targetNodeIds.join(", ") || "none"));
  if (data.transmitted === false) lines.push("Nothing was sent.");
  if (data.transmitted === true) lines.push("Sent to the named yards.");
  if (Array.isArray(data.nodes)) {
    for (const node of data.nodes) {
      const answers = Array.isArray(node.answers) ? node.answers : [];
      const text = node.ok === false ? "No supplier answer · " + (node.error || "connection failed") :
        answers.map(answer => {
          const basis = [];
          for (const note of answer.notes || []) {
            if (typeof note !== "string") continue;
            const [name, value] = note.split("=");
            if (name === "issue") basis.push(value);
            if (!/^\d+(\.\d+)?$/.test(value)) continue;
            if (name === "parent unit USD") basis.push("board $" + Number(value).toFixed(2));
            if (name === "service cents") basis.push("services $" + (Number(value) / 100).toFixed(2));
            if (name === "pickup lead days") basis.push("pickup in " + value + " days");
            if (name === "below pickup minimum in cents") basis.push("below $" + (Number(value) / 100).toFixed(2) + " minimum");
          }
          const offer = node.offers?.find(o => o.packageId === answer.jobId);
          if (basis.length && offer?.terms?.E01) basis.push("extra tags " + offer.terms.E01);
          return [answer.jobId, answer.status, answer.refuseCode,
            answer.totalUsd != null ? "$" + answer.totalUsd.toFixed(2) : "", ...basis].filter(Boolean).join(" · ");
        }).join("; ");
      lines.push((node.nodeId || "yard") + (text ? ": " + text : ""));
    }
  }
  if (data.approvalRevision) lines.push("Approval revision " + data.approvalRevision);
  if (data.previewExpiresAt) lines.push("Preview expires " + data.previewExpiresAt);
  if (Array.isArray(data)) for (const row of data)
    lines.push([row.receiptId || 'Pending', row.offer.nodeId, row.offer.packageId, row.offer.revisionId,
      '$' + (row.offer.totalCents / 100).toFixed(2)].join(' · '));
  if (data.receiptId) lines.push('Reservation ' + data.receiptId + ' · ' + data.offer.nodeId + ' · $' + data.totalUsd);
  if (data.status) lines.push("Status " + data.status);
  if (!lines.length) lines.push("Response received.");
  return lines.join("\n");
}

export function intakePanelHtml() {
  return `
    <style>
      #live-intake{margin:1rem 0;padding:1rem;border:1px solid #9a9;background:#f7fbf7}
      #live-intake .live-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:.5rem 0}
      #live-intake button{cursor:pointer;padding:.55rem .7rem}
      #live-intake pre{white-space:pre-wrap;max-height:18rem;overflow:auto;background:#111;color:#e8ffe8;padding:.7rem}
      #live-intake input{min-width:16rem}
      #live-yards{display:flex;flex-wrap:wrap;gap:.75rem;margin:.5rem 0}
      #live-yards input{min-width:0}
      #live-intake h3{margin:1rem 0 .25rem;font-size:1rem}
      #live-summary{white-space:pre-wrap}
    </style>
    <h2>Under-the-hood intake</h2>
    <p>Live Greensboro intake. Manual buttons work with the helper hidden. Preview does not send the home. Confirm sends only the selected package fields to the checked yards. None are checked until you check them. Cancel sends nothing.</p>
    <h3>1. Ingestion and record</h3>
    <div class="live-actions">
      <button type="button" data-live="load">Load Greensboro twin</button>
      <button type="button" data-live="room">Save hall measurement</button>
      <button type="button" data-live="opening">Save W-002</button>
      <button type="button" data-live="guest">Save guest session</button>
      <button type="button" data-live="promote">Promote guest</button>
    </div>
    <fieldset><legend>Two 2×4 braces · parallel 30° face miters and centered spots</legend>
      <label>Length in inches <input id="brace-length" type="number" value="16" step="any"></label>
      <label>Species <input id="brace-species" value="spf"></label>
      <label>Grade <input id="brace-grade" value="construction"></label>
      <button type="button" data-live="brace">Save brace definition</button>
    </fieldset>
    <h3>2. Validation</h3>
    <div class="live-actions"><button type="button" data-live="validate">Validate packages</button></div>
    <h3>3. Disclosure preview</h3>
    <div id="live-yards"></div>
    <label>Selected packages <input id="live-packages" value="home-1:0" maxlength="80"></label>
    <div class="live-actions"><button type="button" data-live="quote">Preview disclosure</button></div>
    <h3>4. Confirm or cancel</h3>
    <div class="live-actions">
      <button type="button" data-live="confirm">Confirm selected disclosure</button>
      <button type="button" data-live="cancel">Cancel disclosure</button>
    </div>
    <h3>5. Yard answers and accept</h3>
    <div class="live-actions"><label>Offer <select id="live-offers"></select></label><button type="button" data-live="accept">Accept selected offer</button><button type="button" data-live="receipts">View receipts</button></div>
    <h3>6. Bills, export, and helper</h3>
    <label>Helper instruction <input id="live-helper-text" value="compare the utility bill" maxlength="240"></label>
    <div class="live-actions">
      <button type="button" data-live="bill">Compare utility bills</button>
      <button type="button" data-live="export">Export work package</button>
      <button type="button" data-live="helper">Ask helper</button>
    </div>
    <h3>Summary</h3>
    <p id="live-summary">Ready.</p>
    <details>
      <summary>Show raw JSON</summary>
      <pre id="live-output" role="status">Ready.</pre>
    </details>`;
}

async function call(path, options) {
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({ error: "UNREADABLE" }));
  return { status: response.status, data };
}

function show(summary, output, payload) {
  const words = yardChoiceText(payload?.data?.error);
  summary.textContent = words || summarizeIntake(payload);
  output.textContent = JSON.stringify(payload, null, 2);
}

export function mountIntake(root) {
  if (!root || root.dataset.ready === "1") return;
  root.dataset.ready = "1";
  root.innerHTML = intakePanelHtml();
  const output = root.querySelector("#live-output");
  const summary = root.querySelector("#live-summary");
  const yardBox = root.querySelector("#live-yards");
  let preview = null;
  const offers = root.querySelector('#live-offers');
  function packageIds() {
    return root.querySelector("#live-packages").value.split(",").map((id) => id.trim()).filter(Boolean);
  }
  function selectedYards() {
    return checkedYardIds([...yardBox.querySelectorAll("input")]);
  }
  call("/v1/home-1/yards").then((listed) => {
    for (const yard of listed.data.yards || []) {
      const control = yardControl(yard);
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = control.type;
      input.checked = control.checked;
      input.value = control.value;
      label.append(input, " " + control.label);
      yardBox.append(label);
    }
  }).catch((error) => { summary.textContent = error.message; });
  root.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-live]");
    if (!button) return;
    button.disabled = true;
    try {
      const action = button.dataset.live;
      const targetNodeIds = selectedYards();
      let result;
      if (action === "load") result = await call("/v1/home-1/twin");
      else if (action === "brace") {
        result = await call("/v1/home-1/twin/brace", { method: "POST", headers, body: JSON.stringify({
          lengthIn: root.querySelector('#brace-length').valueAsNumber,
          species: root.querySelector('#brace-species').value, grade: root.querySelector('#brace-grade').value }) });
        preview = null;
        offers.replaceChildren();
      }
      else if (action === "receipts") {
        result = await call("/v1/home-1/receipts");
        offers.replaceChildren(new Option('Choose a pending decision to retry', ''));
        for (const row of result.data) if (row.pending) {
          const o = row.offer;
          offers.add(new Option(['Retry',o.nodeId,o.packageId,o.revisionId,'$'+(o.totalCents/100).toFixed(2),
            o.expiresAt,JSON.stringify(o.terms)].join(' · '), JSON.stringify(row)));
        }
      }
      else if (action === "room") result = await call("/v1/home-1/twin/room", { method: "POST", headers, body: JSON.stringify({ room: { id: "room-hall", name: "Hall", lengthIn: 120, widthIn: 48, heightIn: 96 } }) });
      else if (action === "opening") result = await call("/v1/home-1/twin/opening", { method: "POST", headers, body: JSON.stringify({ opening: { id: "W-002", roomId: "room-hall", kind: "window", widthIn: 24, heightIn: 36, sillHeightIn: 42 } }) });
      else if (action === "guest") result = await call("/v1/home-1/twin/guest", { method: "POST", headers, body: JSON.stringify({ id: "guest-alcove", play: { kind: "alcove", species: "poplar" }, rooms: [{ id: "room-nook", name: "Nook", lengthIn: 80, widthIn: 40, heightIn: 96 }], openings: [{ id: "W-014", roomId: "room-nook", kind: "window", widthIn: 20, heightIn: 30, sillHeightIn: 18 }] }) });
      else if (action === "promote") result = await call("/v1/home-1/twin/promote", { method: "POST", headers, body: JSON.stringify({ guestId: "guest-alcove" }) });
      else if (action === "validate") result = await call("/v1/home-1/validate", { method: "POST", headers, body: "{}" });
      else if (action === "quote") {
        result = await call("/v1/home-1/fanout", { method: "POST", headers, body: JSON.stringify({ action: "preview", packageIds: packageIds(), targetNodeIds }) });
        preview = result.data;
        offers.replaceChildren();
      }
      else if (action === "confirm") {
        result = await call("/v1/home-1/fanout", { method: "POST", headers, body: JSON.stringify({ action: "confirm", token: preview?.token, packageIds: preview?.packageIds, revisions: preview?.revisions, targetNodeIds }) });
        offers.replaceChildren(new Option('Choose a supplier and scope', ''));
        for (const node of result.data.nodes || []) for (const offer of node.offers || []) {
          const pkg = preview.wire.packages.find(p => p.packageId === offer.packageId);
          const label = [node.displayName, offer.packageId, pkg.kind, '$' + (offer.totalCents / 100).toFixed(2),
            offer.method, offer.expiresAt, offer.revisionId, JSON.stringify(offer.terms), JSON.stringify(pkg.definition)].join(' · ');
          offers.add(new Option(label, JSON.stringify(offer)));
        }
      }
      else if (action === "cancel") result = await call("/v1/home-1/fanout", { method: "POST", headers, body: JSON.stringify({ action: "cancel", token: preview?.token }) });
      else if (action === "accept") {
        if (!offers.value) throw Error('Choose a current offer.');
        const choice = JSON.parse(offers.value);
        const offer = choice.pending ? choice.offer : choice;
        if (!targetNodeIds.includes(offer.nodeId)) throw Error('Confirm the selected yards again.');
        result = await call("/v1/home-1/accept", { method: "POST", headers, body: JSON.stringify({
          token: choice.pending ? choice.token : preview.token, nodeId: offer.nodeId, packageId: offer.packageId, offerId: offer.id, consent: true,
          revision: choice.pending ? choice.revision : preview.revisions.find(row => row.packageId === offer.packageId).revision }) });
      }
      else if (action === "bill") result = await call("/v1/home-1/utility", { method: "POST", headers, body: JSON.stringify({ bill: { id: "bill-2026-07", periodStart: "2026-06-15", periodEnd: "2026-07-14", kwh: 980, rateCents: 12, totalCents: 11760 } }) });
      else if (action === "export") result = await call("/v1/home-1/twin/export");
      else result = await call("/v1/home-1/helper", { method: "POST", headers, body: JSON.stringify({ message: root.querySelector("#live-helper-text").value }) });
      show(summary, output, result);
    } catch (error) {
      summary.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}

if (typeof document !== "undefined") {
  const found = document.getElementById("live-intake");
  if (found) mountIntake(found);
}
