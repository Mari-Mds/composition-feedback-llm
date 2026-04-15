const SAMPLE = {
  level: "B1",
  composition:
    "Last weekend I go to the beach with my familly. The wheater was very nice and we was swiming all the day. My little brother, he don't know swim, so my father teached him. After that, we eated sandwichs in the sand and I drinked a lot of lemonade because I was very thirsty. On the evening, we returned to home tired but happys. It was the most better weekend of this summer and I hope we can to go again soon.",
};

const form = document.getElementById("eval-form");
const levelEl = document.getElementById("level");
const compEl = document.getElementById("composition");
const submitBtn = document.getElementById("submit-btn");
const sampleBtn = document.getElementById("load-sample");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");

sampleBtn.addEventListener("click", () => {
  levelEl.value = SAMPLE.level;
  compEl.value = SAMPLE.composition;
  compEl.focus();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const composition = compEl.value.trim();
  const expected_level = levelEl.value;
  if (!composition) return;

  setStatus("loading", "Evaluating composition…");
  resultsEl.classList.add("hidden");
  submitBtn.disabled = true;

  try {
    const resp = await fetch("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ composition, expected_level }),
    });
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`${resp.status}: ${text}`);
    }
    const data = await resp.json();
    render(data.feedback);
    setStatus(null);
  } catch (err) {
    setStatus("error", `Something went wrong: ${err.message}`);
  } finally {
    submitBtn.disabled = false;
  }
});

function setStatus(kind, msg) {
  if (!kind) {
    statusEl.classList.add("hidden");
    statusEl.className = "status hidden";
    statusEl.textContent = "";
    return;
  }
  statusEl.className = `status ${kind}`;
  statusEl.textContent = msg;
}

const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

function levelPillClass(expected, observed) {
  if (!observed) return "";
  const e = LEVEL_ORDER.indexOf(expected);
  const o = LEVEL_ORDER.indexOf(observed);
  if (e === -1 || o === -1) return "";
  if (o === e) return "match";
  if (o < e) return "below";
  return "above";
}

function render(fb) {
  const la = fb.level_alignment || {};
  const expectedEl = document.getElementById("lvl-expected");
  const observedEl = document.getElementById("lvl-observed");
  expectedEl.textContent = la.expected || "—";
  observedEl.textContent = la.observed || "—";
  observedEl.className = "pill " + levelPillClass(la.expected, la.observed);
  document.getElementById("lvl-explanation").textContent =
    la.explanation || "";

  document.getElementById("motivational").textContent =
    fb.motivational_feedback || "";

  fillList("strengths", fb.strengths);
  fillList("areas", fb.areas_for_improvement);
  renderCorrections(fb.corrections || []);
  document.getElementById("rewrite").textContent = fb.suggested_rewrite || "";

  resultsEl.classList.remove("hidden");
  resultsEl.scrollIntoView({ behavior: "smooth", block: "start" });
}

function fillList(id, items) {
  const el = document.getElementById(id);
  el.innerHTML = "";
  (items || []).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    el.appendChild(li);
  });
}

function renderCorrections(list) {
  const container = document.getElementById("corrections");
  container.innerHTML = "";
  if (!list.length) {
    container.innerHTML =
      '<p style="color: var(--ok); margin: 0;">No corrections needed — great work!</p>';
    return;
  }
  list.forEach((c) => {
    const wrap = document.createElement("div");
    wrap.className = "correction";
    const type = (c.type || "other").toLowerCase();
    wrap.innerHTML = `
      <div class="head">
        <span class="type-tag ${escapeAttr(type)}">${escapeHtml(type.replace("_", " "))}</span>
      </div>
      <div class="diff">
        <span class="orig">${escapeHtml(c.original || "")}</span>
        <span class="fix">${escapeHtml(c.corrected || "")}</span>
      </div>
      <p class="explain">${escapeHtml(c.explanation || "")}</p>
    `;
    container.appendChild(wrap);
  });
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
function escapeAttr(s) {
  return String(s).replace(/[^a-z0-9_-]/gi, "");
}
