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

async function call(path, options) {
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({ error: "UNREADABLE" }));
  return { status: response.status, data };
}

function show(target, payload) {
  const words = yardChoiceText(payload?.data?.error);
  target.textContent = words ? words + "\n" + JSON.stringify(payload, null, 2) : JSON.stringify(payload, null, 2);
}

export function mountIntake(root) {
  if (!root || root.dataset.ready === "1") return;
  root.dataset.ready = "1";
  root.innerHTML = `
    <style>
      #live-intake{margin:1rem 0;padding:1rem;border:1px solid #9a9;background:#f7fbf7}
      #live-intake .live-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:.5rem 0}
      #live-intake button{cursor:pointer;padding:.55rem .7rem}
      #live-intake pre{white-space:pre-wrap;max-height:18rem;overflow:auto;background:#111;color:#e8ffe8;padding:.7rem}
      #live-intake input{min-width:16rem}
      #live-yards{display:flex;flex-wrap:wrap;gap:.75rem;margin:.5rem 0}
      #live-yards input{min-width:0}
    </style>
    <h2>Live Greensboro intake</h2>
    <p>Manual buttons work with the helper hidden. Preview does not send the home. Confirm sends only the selected package fields to the checked yards. None are checked until you check them. Cancel sends nothing.</p>
    <div id="live-yards"></div>
    <div class="live-actions">
      <button type="button" data-live="load">Load Greensboro twin</button>
      <button type="button" data-live="room">Save hall measurement</button>
      <button type="button" data-live="opening">Save W-002</button>
      <button type="button" data-live="guest">Save guest session</button>
      <button type="button" data-live="promote">Promote guest</button>
      <button type="button" data-live="validate">Validate packages</button>
      <button type="button" data-live="quote">Preview disclosure</button>
      <button type="button" data-live="confirm">Confirm selected disclosure</button>
      <button type="button" data-live="cancel">Cancel disclosure</button>
      <button type="button" data-live="accept">Accept assembly offer</button>
      <button type="button" data-live="bill">Compare utility bills</button>
      <button type="button" data-live="export">Export work package</button>
      <button type="button" data-live="helper">Ask helper</button>
    </div>
    <label>Selected packages <input id="live-packages" value="home-1:0" maxlength="80"></label>
    <label>Helper instruction <input id="live-helper-text" value="compare the utility bill" maxlength="240"></label>
    <pre id="live-output" role="status">Ready.</pre>`;
  const output = root.querySelector("#live-output");
  const yardBox = root.querySelector("#live-yards");
  let preview = null;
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
  }).catch((error) => { output.textContent = error.message; });
  root.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-live]");
    if (!button) return;
    button.disabled = true;
    try {
      const action = button.dataset.live;
      const targetNodeIds = selectedYards();
      let result;
      if (action === "load") result = await call("/v1/home-1/twin");
      else if (action === "room") result = await call("/v1/home-1/twin/room", { method: "POST", headers, body: JSON.stringify({ room: { id: "room-hall", name: "Hall", lengthIn: 120, widthIn: 48, heightIn: 96 } }) });
      else if (action === "opening") result = await call("/v1/home-1/twin/opening", { method: "POST", headers, body: JSON.stringify({ opening: { id: "W-002", roomId: "room-hall", kind: "window", widthIn: 24, heightIn: 36, sillHeightIn: 42 } }) });
      else if (action === "guest") result = await call("/v1/home-1/twin/guest", { method: "POST", headers, body: JSON.stringify({ id: "guest-alcove", play: { kind: "alcove", species: "poplar" }, rooms: [{ id: "room-nook", name: "Nook", lengthIn: 80, widthIn: 40, heightIn: 96 }], openings: [{ id: "W-014", roomId: "room-nook", kind: "window", widthIn: 20, heightIn: 30, sillHeightIn: 18 }] }) });
      else if (action === "promote") result = await call("/v1/home-1/twin/promote", { method: "POST", headers, body: JSON.stringify({ guestId: "guest-alcove" }) });
      else if (action === "validate") result = await call("/v1/home-1/validate", { method: "POST", headers, body: "{}" });
      else if (action === "quote") {
        result = await call("/v1/home-1/fanout", { method: "POST", headers, body: JSON.stringify({ action: "preview", packageIds: packageIds(), targetNodeIds }) });
        preview = result.data;
      }
      else if (action === "confirm") result = await call("/v1/home-1/fanout", { method: "POST", headers, body: JSON.stringify({ action: "confirm", token: preview?.token, packageIds: preview?.packageIds, revisions: preview?.revisions, targetNodeIds }) });
      else if (action === "cancel") result = await call("/v1/home-1/fanout", { method: "POST", headers, body: JSON.stringify({ action: "cancel", token: preview?.token }) });
      else if (action === "accept") {
        if (!targetNodeIds.includes("yard-service")) {
          result = { status: 409, data: { error: "TARGET_YARDS_REQUIRED", transmitted: false } };
        } else {
          result = await call("/v1/home-1/accept", { method: "POST", headers, body: JSON.stringify({ token: preview?.token, nodeId: "yard-service", packageId: "home-1:5", revision: preview?.revisions?.find((row) => row.packageId === "home-1:5")?.revision }) });
        }
      }
      else if (action === "bill") result = await call("/v1/home-1/utility", { method: "POST", headers, body: JSON.stringify({ bill: { id: "bill-2026-07", periodStart: "2026-06-15", periodEnd: "2026-07-14", kwh: 980, rateCents: 12, totalCents: 11760 } }) });
      else if (action === "export") result = await call("/v1/home-1/twin/export");
      else result = await call("/v1/home-1/helper", { method: "POST", headers, body: JSON.stringify({ message: root.querySelector("#live-helper-text").value }) });
      show(output, result);
    } catch (error) {
      output.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}

if (typeof document !== "undefined") {
  const found = document.getElementById("live-intake");
  if (found) mountIntake(found);
}