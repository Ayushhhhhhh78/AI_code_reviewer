const codeInput = document.getElementById("codeInput");
const languageSelect = document.getElementById("language");
const focusSelect = document.getElementById("focus");
const reviewBtn = document.getElementById("reviewBtn");
const charCount = document.getElementById("charCount");
const fileInput = document.getElementById("fileInput");

const placeholder = document.getElementById("placeholder");
const loader = document.getElementById("loader");
const errorBox = document.getElementById("errorBox");
const results = document.getElementById("results");

const SAMPLES = {
  bug: {
    lang: "JavaScript",
    code: `function getAverage(numbers) {
  let total = 0;
  for (let i = 0; i <= numbers.length; i++) {
    total += numbers[i];
  }
  return total / numbers.length;
}`,
  },
  security: {
    lang: "JavaScript",
    code: `app.get("/user", async (req, res) => {
  const userId = req.query.id;
  const query = "SELECT * FROM users WHERE id = '" + userId + "'";
  const user = await db.query(query);
  res.json(user);
});`,
  },
  clean: {
    lang: "Python",
    code: `def calculate_total(prices: list[float], tax_rate: float = 0.18) -> float:
    if not prices:
        return 0.0
    subtotal = sum(prices)
    return round(subtotal * (1 + tax_rate), 2)`,
  },
};

// Update character counter
function updateCharCount() {
  charCount.textContent = `${codeInput.value.length.toLocaleString()} / 12,000 chars`;
}
codeInput.addEventListener("input", updateCharCount);

// Support Tab indentation inside textarea
codeInput.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    const start = codeInput.selectionStart;
    const end = codeInput.selectionEnd;
    codeInput.value = codeInput.value.substring(0, start) + "  " + codeInput.value.substring(end);
    codeInput.selectionStart = codeInput.selectionEnd = start + 2;
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    runReview();
  }
});

// Load sample snippets
document.querySelectorAll("[data-sample]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const sample = SAMPLES[btn.dataset.sample];
    codeInput.value = sample.code;
    languageSelect.value = sample.lang;
    updateCharCount();
  });
});

// Read uploaded code file locally
fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    codeInput.value = ev.target.result;
    updateCharCount();
  };
  reader.readAsText(file);
});

// Submit code to backend
async function runReview() {
  const code = codeInput.value.trim();
  if (!code) {
    showError("Please paste or upload some code first.");
    return;
  }

  placeholder.classList.add("hidden");
  results.classList.add("hidden");
  errorBox.classList.add("hidden");
  loader.classList.remove("hidden");
  reviewBtn.disabled = true;

  try {
    const res = await fetch("/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        language: languageSelect.value,
        focus: focusSelect.value,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Something went wrong.");

    renderResults(data);
  } catch (err) {
    showError(err.message);
  } finally {
    loader.classList.add("hidden");
    reviewBtn.disabled = false;
  }
}

function showError(msg) {
  placeholder.classList.add("hidden");
  results.classList.add("hidden");
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
}

function renderResults(data) {
  document.getElementById("scoreBadge").textContent = `${data.score}/10`;
  document.getElementById("summaryText").textContent = data.summary;
  document.getElementById("issueCount").textContent = data.issues.length;

  const issuesList = document.getElementById("issuesList");
  issuesList.innerHTML = "";

  if (data.issues.length === 0) {
    const cleanMsg = document.createElement("p");
    cleanMsg.textContent = "No major issues found—this code looks solid.";
    cleanMsg.style.color = "#86efac";
    issuesList.appendChild(cleanMsg);
  } else {
    data.issues.forEach((issue) => {
      const card = document.createElement("div");
      card.className = `issue-card ${issue.severity}`;

      card.innerHTML = `
        <div class="issue-meta">
          <span class="tag">${escapeHtml(issue.severity)}</span>
          <span class="tag">${escapeHtml(issue.category)}</span>
          <span class="tag">${escapeHtml(issue.location)}</span>
        </div>
        <p>${escapeHtml(issue.problem)}</p>
        <div class="issue-fix"><strong>Fix:</strong> ${escapeHtml(issue.suggestion)}</div>
      `;
      issuesList.appendChild(card);
    });
  }

  const codeBlock = document.getElementById("refactoredCode");
  codeBlock.removeAttribute("data-highlighted");
  codeBlock.textContent = data.refactored_code;
  hljs.highlightElement(codeBlock);

  results.classList.remove("hidden");
}

// Copy refactored code
document.getElementById("copyBtn").addEventListener("click", async (e) => {
  const text = document.getElementById("refactoredCode").textContent;
  await navigator.clipboard.writeText(text);
  e.target.textContent = "Copied!";
  setTimeout(() => (e.target.textContent = "Copy Code"), 1500);
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

reviewBtn.addEventListener("click", runReview);
