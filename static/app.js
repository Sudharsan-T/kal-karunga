const recordBtn = document.getElementById("recordBtn");
const recordLabel = document.getElementById("recordLabel");
const recHint = document.getElementById("recHint");
const recTimer = document.getElementById("recTimer");
const voicePanel = document.getElementById("voicePanel");
const quickChips = document.getElementById("quickChips");
const taskForm = document.getElementById("taskForm");
const taskText = document.getElementById("taskText");
const charCount = document.getElementById("charCount");
const dueAt = document.getElementById("dueAt");
const reminderLanguage = document.getElementById("reminderLanguage");
const saveBtn = document.getElementById("saveBtn");
const saveLabel = document.getElementById("saveLabel");
const timeHint = document.getElementById("timeHint");
const timeHintText = document.getElementById("timeHintText");
const statusBox = document.getElementById("statusBox");
const taskList = document.getElementById("taskList");
const keyBanner = document.getElementById("keyBanner");
const configPill = document.getElementById("configPill");
const configPillText = document.getElementById("configPillText");
const navTaskCount = document.getElementById("navTaskCount");
const statActive = document.getElementById("statActive");
const statDue = document.getElementById("statDue");
const statDuePill = document.getElementById("statDuePill");
const statDone = document.getElementById("statDone");
const seedBtn = document.getElementById("seedBtn");
const clearDoneBtn = document.getElementById("clearDoneBtn");
const filterTabs = Array.from(document.querySelectorAll(".filter-tab"));
const engineModeBadge = document.getElementById("engineModeBadge");
const modelsGrid = document.getElementById("modelsGrid");
const metricTotal = document.getElementById("metricTotal");
const metricOk = document.getElementById("metricOk");
const metricFallback = document.getElementById("metricFallback");
const metricError = document.getElementById("metricError");
const metricLastMs = document.getElementById("metricLastMs");
const metricAvgMs = document.getElementById("metricAvgMs");
const verifyBtn = document.getElementById("verifyBtn");
const refreshStatusBtn = document.getElementById("refreshStatusBtn");
const verifyResult = document.getElementById("verifyResult");
const callLogList = document.getElementById("callLogList");

const DEFAULT_REC_HINT =
  "Try Tanglish: naalaiku kaalaila amma ku call pannanum. Try Hinglish: kal shaam 6 baje gym jana hai. Or: call amma in 15 seconds.";

const QUICK_EXAMPLES = [
  { lang: "ta", label: "Demo 15s", text: "Amma ku call pannanum in 15 seconds", demo: true },
  { lang: "ta", label: "Tanglish → Tamil", text: "Naalaiku kaalaila amma ku call pannanum" },
  { lang: "hi", label: "Hinglish → Hindi", text: "Kal shaam 6 baje gym jana hai" },
  { lang: "te", label: "Hinglish → Telugu", text: "Kal dopahar 2 baje project demo hai" },
  { lang: "bn", label: "Hinglish → Bengali", text: "Aaj raat 9 baje bill bharna hai" },
];

const FALLBACK_LANGUAGES = [
  { key: "hinglish", label: "Hinglish", code: "hi-IN" },
  { key: "tanglish", label: "Tanglish", code: "ta-IN" },
  { key: "hi", label: "Hindi", code: "hi-IN" },
  { key: "ta", label: "Tamil", code: "ta-IN" },
  { key: "te", label: "Telugu", code: "te-IN" },
  { key: "kn", label: "Kannada", code: "kn-IN" },
  { key: "ml", label: "Malayalam", code: "ml-IN" },
  { key: "bn", label: "Bengali", code: "bn-IN" },
  { key: "mr", label: "Marathi", code: "mr-IN" },
  { key: "gu", label: "Gujarati", code: "gu-IN" },
  { key: "pa", label: "Punjabi", code: "pa-IN" },
  { key: "od", label: "Odia", code: "od-IN" },
];

const pageLoadedAt = Date.now();
const spokenKeys = new Set();
const blockedReminders = new Map();
const busyTaskActions = new Set();

let availableLanguages = [...FALLBACK_LANGUAGES];
let currentTasks = [];
let activeFilter = "all";
let sarvamConfigured = false;
let mediaRecorder = null;
let mediaStream = null;
let audioChunks = [];
let timerInterval = null;
let recordStartMs = 0;
let activeAudio = null;
let activeAudioUrl = null;
let activeAudioTaskId = null;
let loadingAudioTaskId = null;
let parseTimer = null;
let parseSeq = 0;
let userPickedLanguage = false;

function safeDecodeHeader(raw) {
  if (!raw) return "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function createSvgIcon(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "15");
  svg.setAttribute("height", "15");

  const addPath = (d) => {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  };
  const addCircle = (cx, cy, r) => {
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", cx);
    c.setAttribute("cy", cy);
    c.setAttribute("r", r);
    svg.appendChild(c);
  };
  const addPoly = (pts) => {
    const p = document.createElementNS(ns, "polygon");
    p.setAttribute("points", pts);
    svg.appendChild(p);
  };

  if (kind === "clock") {
    addCircle("12", "12", "9");
    addPath("M12 7v5l3 2");
  } else if (kind === "speaker") {
    addPoly("11 5 6 9 2 9 2 15 6 15 11 19 11 5");
    addPath("M15.5 8.5a5 5 0 0 1 0 7");
    addPath("M18.8 5.2a9.5 9.5 0 0 1 0 13.6");
  } else if (kind === "stop") {
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", "6");
    rect.setAttribute("y", "6");
    rect.setAttribute("width", "12");
    rect.setAttribute("height", "12");
    rect.setAttribute("rx", "2");
    svg.appendChild(rect);
  } else if (kind === "check") {
    addPath("M20 6 9 17l-5-5");
  } else if (kind === "undo") {
    addPath("M3 7v6h6");
    addPath("M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13");
  } else if (kind === "trash") {
    addPath("M3 6h18");
    addPath("M8 6V4h8v2");
    addPath("M19 6l-1 14H6L5 6");
  } else if (kind === "info") {
    addCircle("12", "12", "9");
    addPath("M12 16v-4");
    addPath("M12 8h.01");
  } else if (kind === "error") {
    addCircle("12", "12", "9");
    addPath("m15 9-6 6");
    addPath("m9 9 6 6");
  } else if (kind === "bell") {
    addPath("M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9");
    addPath("M13.73 21a2 2 0 0 1-3.46 0");
  }
  return svg;
}

const USER_TZ = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
})();

const LANG_PREF_KEY = "kal_reminder_language";
const NAG_PREF_KEY = "kal_nag_level";

function getTzParts(dateOrMs, tz = USER_TZ) {
  const d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const out = {};
  for (const part of fmt.formatToParts(d)) {
    if (part.type !== "literal") out[part.type] = Number(part.value);
  }
  return out;
}

function getTzOffsetMs(utcMs, tz = USER_TZ) {
  const p = getTzParts(utcMs, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

function localInputToUtcIso(localStr, tz = USER_TZ) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec((localStr || "").trim());
  if (!m) return localStr;
  const [, yy, mo, dd, hh, mi, ss] = m;
  const sec = ss ? Number(ss) : 0;
  const guessUtc = Date.UTC(Number(yy), Number(mo) - 1, Number(dd), Number(hh), Number(mi), sec);
  const off1 = getTzOffsetMs(guessUtc, tz);
  let realUtc = guessUtc - off1;
  const off2 = getTzOffsetMs(realUtc, tz);
  if (off2 !== off1) realUtc = guessUtc - off2;
  const iso = new Date(realUtc).toISOString();
  return sec !== 0 ? iso.replace(/\.000Z$/, "Z") : iso.replace(/:00\.000Z$/, "Z");
}

function utcIsoToLocalInput(utcIso, tz = USER_TZ, includeSeconds = false) {
  const ms = new Date(utcIso).getTime();
  if (Number.isNaN(ms)) return "";
  const p = getTzParts(ms, tz);
  const base = `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
  return includeSeconds || p.second !== 0 ? `${base}:${pad(p.second)}` : base;
}

function dueKey(task) {
  return `${task.id}|${task.due_at}`;
}

function parseLocalDueMs(iso) {
  if (!iso) return NaN;
  return new Date(iso).getTime();
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function formatDueIso(date, includeSeconds = false) {
  return utcIsoToLocalInput(date.toISOString(), USER_TZ, includeSeconds);
}

function formatLatency(ms) {
  if (ms === null || ms === undefined || Number.isNaN(Number(ms))) return "—";
  const val = Number(ms);
  if (val >= 1000) return `${(val / 1000).toFixed(2)}s`;
  return `${Math.round(val)}ms`;
}

function formatCountdown(iso, isDone) {
  if (isDone) return "";
  const dueMs = parseLocalDueMs(iso);
  if (Number.isNaN(dueMs)) return "";
  const diffSec = Math.round((dueMs - Date.now()) / 1000);
  if (diffSec <= 0) {
    const ago = Math.abs(diffSec);
    if (ago < 60) return "due now";
    if (ago < 3600) return `${Math.floor(ago / 60)}m ago`;
    if (ago < 86400) return `${Math.floor(ago / 3600)}h ago`;
    return `${Math.floor(ago / 86400)}d ago`;
  }
  if (diffSec < 60) return `in ${diffSec}s`;
  if (diffSec < 3600) return `in ${Math.ceil(diffSec / 60)}m`;
  if (diffSec < 86400) return `in ${Math.floor(diffSec / 3600)}h ${Math.floor((diffSec % 3600) / 60)}m`;
  return `in ${Math.floor(diffSec / 86400)}d`;
}

function updateCharCount() {
  charCount.textContent = `${taskText.value.length}/300`;
}

function updateActiveQuickChip() {
  if (!quickChips) return;
  const normalized = taskText.value.trim().toLowerCase();
  quickChips.querySelectorAll(".chip").forEach((btn) => {
    const active = normalized.length > 0 && btn.dataset.text.trim().toLowerCase() === normalized;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

function renderQuickChips() {
  if (!quickChips) return;
  quickChips.textContent = "";
  for (const item of QUICK_EXAMPLES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = item.demo ? "chip is-demo-chip" : "chip";
    btn.dataset.text = item.text;
    btn.setAttribute("aria-pressed", "false");

    const langSpan = document.createElement("span");
    langSpan.className = "chip-lang";
    langSpan.textContent = item.label;

    const textSpan = document.createElement("span");
    textSpan.className = "chip-text";
    textSpan.textContent = item.text;

    btn.appendChild(langSpan);
    btn.appendChild(textSpan);
    btn.addEventListener("click", async () => {
      taskText.value = item.text;
      if (!userPickedLanguage || item.demo) {
        if (typeof setActiveLanguage === "function") {
          setActiveLanguage(item.lang, { userPicked: Boolean(item.demo), persist: true });
        } else {
          reminderLanguage.value = item.lang;
        }
      }
      updateCharCount();
      updateActiveQuickChip();
      await detectTimeWords(item.text);
      showStatus(
        item.demo
          ? "15-second demo phrase loaded. Tap Save & Play Nudge and keep the page open."
          : "Phrase loaded. Tweak language or time, then tap Save & Play Nudge.",
        "info"
      );
      taskText.focus();
    });
    quickChips.appendChild(btn);
  }
}

function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
    return String(a.due_at || "").localeCompare(String(b.due_at || ""));
  });
}

function filterTasks(tasks) {
  const now = Date.now();
  return tasks.filter((t) => {
    if (activeFilter === "active") return !t.done;
    if (activeFilter === "done") return Boolean(t.done);
    if (activeFilter === "due") {
      if (t.done) return false;
      const dueMs = parseLocalDueMs(t.due_at);
      return !Number.isNaN(dueMs) && dueMs <= now;
    }
    return true;
  });
}

function updateStats(tasks) {
  const now = Date.now();
  let active = 0;
  let due = 0;
  let done = 0;
  for (const t of tasks) {
    if (t.done) {
      done += 1;
    } else {
      active += 1;
      const dueMs = parseLocalDueMs(t.due_at);
      if (!Number.isNaN(dueMs) && dueMs <= now) {
        due += 1;
      }
    }
  }
  navTaskCount.textContent = String(active);
  statActive.textContent = String(active);
  statDone.textContent = String(done);
  statDue.textContent = String(due);
  statDuePill.hidden = due === 0;
  statDuePill.classList.toggle("is-due-stat", due > 0);
  clearDoneBtn.hidden = done === 0;
  if (typeof updateStreakCard === "function") updateStreakCard(tasks);
}

function setDefaultDueTime() {
  const d = new Date(Date.now() + 30 * 60 * 1000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  dueAt.value = formatDueIso(d);
  hideTimeHint();
}

function showTimeHint(message) {
  timeHintText.textContent = message;
  timeHint.hidden = false;
}

function hideTimeHint() {
  timeHint.hidden = true;
  timeHintText.textContent = "";
}

function showStatus(message, kind = "info") {
  statusBox.textContent = "";
  const icon = createSvgIcon(kind === "ok" ? "check" : kind === "error" ? "error" : "info");
  icon.classList.add("status-icon");
  const msgSpan = document.createElement("span");
  msgSpan.textContent = message;
  statusBox.appendChild(icon);
  statusBox.appendChild(msgSpan);
  statusBox.className = `status show ${kind}`;
}

function formatDueDisplay(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    timeZone: USER_TZ,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

async function detectTimeWords(text) {
  const seq = ++parseSeq;
  const cleaned = (text || "").trim();
  if (!cleaned) {
    hideTimeHint();
    return;
  }
  try {
    const res = await fetch("/api/parse-time", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: cleaned, timezone: USER_TZ }),
    });
    if (!res.ok || seq !== parseSeq) return;
    const data = await res.json();
    if (seq !== parseSeq) return;
    if (data.found && (data.due_at_local || data.due_at)) {
      dueAt.value = data.due_at_local || utcIsoToLocalInput(data.due_at, USER_TZ);
      showTimeHint(data.note || "Time is set. You can change it.");
    } else {
      hideTimeHint();
    }
  } catch {
    // Leave due time as it is if check fails
  }
}

function renderEngineStatus(status) {
  if (!status) return;
  const configured = Boolean(status.configured);
  sarvamConfigured = configured;
  keyBanner.hidden = configured;

  configPill.classList.toggle("is-ready", configured);
  configPill.classList.toggle("is-limited", !configured);
  const pillLabel = configured ? "Sarvam live" : "Browser fallback";
  configPillText.textContent = pillLabel;
  configPill.setAttribute("title", pillLabel);
  configPill.setAttribute("aria-label", pillLabel);

  engineModeBadge.textContent = configured ? "Live Sarvam API" : "Browser fallback";
  engineModeBadge.classList.toggle("is-live", configured);
  engineModeBadge.classList.toggle("is-fallback", !configured);

  modelsGrid.textContent = "";
  for (const m of status.models || []) {
    const card = document.createElement("div");
    card.className = "model-card";

    const stage = document.createElement("div");
    stage.className = "model-stage";
    stage.textContent = `${m.stage} · ${m.mode}`;

    const name = document.createElement("div");
    name.className = "model-name";
    name.textContent = m.name;

    const id = document.createElement("div");
    id.className = "model-id";
    id.textContent = m.model;

    const role = document.createElement("p");
    role.className = "model-role";
    role.textContent = m.role;

    card.appendChild(stage);
    card.appendChild(name);
    card.appendChild(id);
    card.appendChild(role);
    modelsGrid.appendChild(card);
  }

  const metrics = status.metrics || {};
  metricTotal.textContent = String(metrics.total_calls ?? 0);
  metricOk.textContent = String(metrics.ok_calls ?? 0);
  metricFallback.textContent = String(metrics.fallback_calls ?? 0);
  metricError.textContent = String(metrics.error_calls ?? 0);
  metricLastMs.textContent = formatLatency(metrics.last_latency_ms);
  metricAvgMs.textContent = formatLatency(metrics.avg_latency_ms);

  const calls = status.recent_calls || [];
  callLogList.textContent = "";
  if (!calls.length) {
    const empty = document.createElement("p");
    empty.className = "log-empty";
    empty.textContent = "No API calls yet in this server session. Save a task, tap Nudge, or click Verify Pipeline.";
    callLogList.appendChild(empty);
    return;
  }

  for (const entry of calls) {
    const row = document.createElement("div");
    row.className = "log-row";

    const left = document.createElement("span");
    const stamp = String(entry.at || "").slice(11, 19);
    left.textContent = `${stamp} · ${entry.stage} · ${entry.model} (${entry.language_code})`;

    const right = document.createElement("span");
    right.style.display = "inline-flex";
    right.style.alignItems = "center";
    right.style.gap = "8px";

    const lat = document.createElement("span");
    lat.textContent = entry.latency_ms !== null && entry.latency_ms !== undefined ? `${entry.latency_ms}ms` : "—";

    const badge = document.createElement("span");
    badge.className = `log-badge is-${entry.status === "ok" ? "ok" : entry.status === "fallback" ? "fallback" : "error"}`;
    badge.textContent = entry.status;

    right.appendChild(lat);
    right.appendChild(badge);
    row.appendChild(left);
    row.appendChild(right);
    callLogList.appendChild(row);
  }
}

async function loadEngineStatus() {
  try {
    const res = await fetch("/api/sarvam/status");
    if (!res.ok) return;
    const data = await res.json();
    renderEngineStatus(data);
  } catch {
    configPillText.textContent = "Offline";
  }
}

async function verifyPipeline() {
  verifyBtn.disabled = true;
  verifyBtn.setAttribute("aria-busy", "true");
  const prevLabel = verifyBtn.textContent;
  verifyBtn.textContent = "Probing…";
  try {
    const res = await fetch("/api/sarvam/verify", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    verifyResult.hidden = false;
    verifyResult.className = `verify-result ${data.ok ? "is-ok" : "is-warn"}`;
    verifyResult.textContent = "";

    const msg = document.createElement("strong");
    msg.textContent = data.cached ? `${data.message} (cached 10s)` : (data.message || "Probe finished.");
    verifyResult.appendChild(msg);

    if (Array.isArray(data.checks) && data.checks.length) {
      const list = document.createElement("ul");
      list.className = "verify-checks";
      for (const chk of data.checks) {
        const li = document.createElement("li");
        li.className = `verify-check-pill ${chk.ok ? "is-ok" : "is-fail"}`;
        const ms = chk.latency_ms !== null && chk.latency_ms !== undefined ? ` · ${chk.latency_ms}ms` : "";
        li.textContent = `${chk.stage}: ${chk.model} — ${chk.ok ? "OK" : "OFF"}${ms} (${chk.detail})`;
        list.appendChild(li);
      }
      verifyResult.appendChild(list);
    }

    if (data.status) {
      renderEngineStatus(data.status);
    } else {
      await loadEngineStatus();
    }
  } catch {
    verifyResult.hidden = false;
    verifyResult.className = "verify-result is-warn";
    verifyResult.textContent = "Could not reach /api/sarvam/verify. Check server logs.";
  } finally {
    verifyBtn.disabled = false;
    verifyBtn.setAttribute("aria-busy", "false");
    verifyBtn.textContent = prevLabel;
  }
}

function pickMimeType() {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  for (const t of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) {
      return t;
    }
  }
  return "";
}

function stopActiveStream() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

async function toggleRecording() {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    return;
  }

  if (!sarvamConfigured) {
    showStatus("Voice recording needs SARVAM_API_KEY in .env. Tap a Quick try phrase or type your task.", "info");
    taskText.focus();
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
    showStatus("Your browser cannot record audio here. Type your task instead.", "error");
    return;
  }

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    showStatus("Please allow microphone access, or type your task instead.", "error");
    return;
  }

  const mimeType = pickMimeType();
  audioChunks = [];
  mediaRecorder = mimeType
    ? new MediaRecorder(mediaStream, { mimeType })
    : new MediaRecorder(mediaStream);

  mediaRecorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      audioChunks.push(event.data);
    }
  };

  mediaRecorder.onstop = async () => {
    const actualType = mediaRecorder.mimeType || mimeType || "audio/webm";
    stopActiveStream();
    voicePanel.classList.remove("is-recording");
    recordBtn.classList.remove("recording");
    recordBtn.setAttribute("aria-pressed", "false");
    recordLabel.textContent = "Speak Task";
    recTimer.textContent = "0s";
    recHint.textContent = "Transcribing with Sarvam Saaras (saaras:v4)…";
    recordBtn.disabled = true;
    recordBtn.setAttribute("aria-busy", "true");
    if (typeof syncRingMicState === "function") syncRingMicState(false, "Wait…");

    const ext = actualType.includes("mp4") ? "m4a" : actualType.includes("ogg") ? "ogg" : "webm";
    const blob = new Blob(audioChunks, { type: actualType });
    await transcribeAudio(blob, `task.${ext}`);

    recordBtn.disabled = false;
    recordBtn.setAttribute("aria-busy", "false");
    recHint.textContent = DEFAULT_REC_HINT;
    if (typeof syncRingMicState === "function") syncRingMicState(false, "Speak");
  };

  mediaRecorder.start();
  recordStartMs = Date.now();
  voicePanel.classList.add("is-recording");
  recordBtn.classList.add("recording");
  recordBtn.setAttribute("aria-pressed", "true");
  recordLabel.textContent = "Stop Recording";
  recTimer.textContent = "0s";
  recHint.textContent = "Recording… tap Stop Recording (or press Esc) when done.";
  if (typeof syncRingMicState === "function") syncRingMicState(true, "0s · Stop");
  timerInterval = setInterval(() => {
    const sec = Math.floor((Date.now() - recordStartMs) / 1000);
    recTimer.textContent = `${sec}s`;
    if (typeof syncRingMicState === "function") syncRingMicState(true, `${sec}s · Stop`);
  }, 500);
}

async function transcribeAudio(blob, filename) {
  const formData = new FormData();
  formData.append("file", blob, filename);

  try {
    const res = await fetch("/api/transcribe", {
      method: "POST",
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    loadEngineStatus();
    if (!res.ok) {
      showStatus(data.error || "Could not hear that clearly. Type your task instead.", "error");
      return;
    }
    taskText.value = data.transcript || "";
    updateCharCount();
    updateActiveQuickChip();
    if (reminderLanguage.value === "hinglish" && data.language_code === "ta-IN" && !userPickedLanguage) {
      if (typeof setActiveLanguage === "function") {
        setActiveLanguage("tanglish", { userPicked: false, persist: true });
      } else {
        reminderLanguage.value = "tanglish";
      }
    }
    await detectTimeWords(taskText.value);
    const msNote = data.latency_ms ? ` (${data.latency_ms}ms via ${data.model})` : "";
    showStatus(`Saaras heard: ${taskText.value}${msNote}. Check time and tap Save.`, "ok");
    taskText.focus();
  } catch {
    showStatus("Could not reach the voice service. Type your task instead.", "error");
  }
}

function stopCurrentAudio(onlyTaskId = null) {
  if (onlyTaskId && activeAudioTaskId !== onlyTaskId) {
    return;
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser cancel quirk
    }
  }
  const hadActive = activeAudioTaskId !== null;
  activeAudioTaskId = null;
  if (hadActive) {
    renderTasks(currentTasks);
  }
}

function speakWithBrowserFallback(taskId, text, langCode) {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    showStatus(`Browser voice unavailable. Reminder words: "${text}"`, "info");
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices() || [];
  const prefix = (langCode || "en").split("-")[0].toLowerCase();
  const voice =
    voices.find((v) => v.lang && v.lang.toLowerCase() === String(langCode).toLowerCase()) ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix)) ||
    voices.find((v) => v.lang && v.lang.toLowerCase() === "en-in") ||
    voices.find((v) => v.default) ||
    voices[0];
  utterance.lang = voice && voice.lang ? voice.lang : langCode || "en-IN";
  if (voice) utterance.voice = voice;
  utterance.rate = 0.98;

  activeAudioTaskId = taskId;
  renderTasks(currentTasks);

  utterance.onend = () => {
    if (activeAudioTaskId === taskId) {
      activeAudioTaskId = null;
      renderTasks(currentTasks);
    }
  };
  utterance.onerror = () => {
    if (activeAudioTaskId === taskId) {
      activeAudioTaskId = null;
      renderTasks(currentTasks);
    }
  };

  try {
    window.speechSynthesis.speak(utterance);
    showStatus(
      `Browser fallback voice (add SARVAM_API_KEY for Sarvam Bulbul): "${text}"`,
      "info"
    );
  } catch {
    activeAudioTaskId = null;
    renderTasks(currentTasks);
    showStatus(`Reminder words ready: "${text}"`, "info");
  }
}

function updateTaskReminderLocally(taskId, fields) {
  currentTasks = currentTasks.map((t) => (t.id === taskId ? { ...t, ...fields } : t));
}

async function playNudge(taskId, options = {}) {
  const isAuto = Boolean(options.auto);
  if (!isAuto && activeAudioTaskId === taskId) {
    stopCurrentAudio(taskId);
    showStatus("Playback stopped.", "info");
    return;
  }

  stopCurrentAudio();
  loadingAudioTaskId = taskId;
  renderTasks(currentTasks);
  showStatus(
    isAuto ? "Time is up. Preparing your reminder…" : "Preparing your voice reminder…",
    "info"
  );

  try {
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/nudge`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        timezone: USER_TZ,
        nag_level: activeNagLevel,
      }),
    });
    loadEngineStatus();

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const task = currentTasks.find((t) => t.id === taskId);
      if (err.nudge_text) {
        const errNag = err.nag_level && NAG_LEVELS[err.nag_level] ? err.nag_level : null;
        const patch = {
          last_nudge_text: err.nudge_text,
          last_nudge_note: err.fallback_note || "",
          last_nudge_provider: err.provider || (res.status === 503 ? "browser-fallback" : "error"),
          last_nudge_models: err.models || [],
          last_nudge_latency_ms: err.latency_ms ?? 0,
        };
        if (errNag) {
          patch.nag_level = errNag;
          patch.nag_level_label = NAG_LEVELS[errNag].label;
          patch.last_nudge_nag_level = errNag;
        }
        if (err.due_at) patch.last_nudge_due_at = err.due_at;
        if (err.nudge_version !== undefined && err.nudge_version !== null) {
          patch.nudge_version = Number(err.nudge_version);
        }
        updateTaskReminderLocally(taskId, patch);
      }
      loadingAudioTaskId = null;
      renderTasks(currentTasks);

      if (res.status === 503 && err.nudge_text) {
        speakWithBrowserFallback(taskId, err.nudge_text, task ? task.language_code : "hi-IN");
        return;
      }

      const extra = err.nudge_text ? ` Reminder words: "${err.nudge_text}"` : "";
      showStatus((err.error || "Could not play the voice reminder.") + extra, "error");
      return;
    }

    const rawNudge = res.headers.get("X-Nudge-Text");
    const nudgeText = safeDecodeHeader(rawNudge);
    const rawFallback = res.headers.get("X-Nudge-Fallback");
    const fallbackNote = safeDecodeHeader(rawFallback);
    const provider = res.headers.get("X-Nudge-Provider") || "sarvam";
    const modelsRaw = res.headers.get("X-Nudge-Models") || "bulbul:v3";
    const models = modelsRaw.split(",").filter(Boolean);
    const latencyRaw = res.headers.get("X-Nudge-Latency-Ms");
    const latencyMs = latencyRaw ? Number(latencyRaw) : null;
    const rawNagHeader = (res.headers.get("X-Nudge-Nag-Level") || "").trim().toLowerCase();
    const resolvedNag = rawNagHeader && NAG_LEVELS[rawNagHeader] ? rawNagHeader : null;
    const headerDueAt = res.headers.get("X-Nudge-Due-At") || "";
    const headerVersionRaw = res.headers.get("X-Nudge-Version");

    const localPatch = {
      last_nudge_text: nudgeText,
      last_nudge_note: fallbackNote,
      last_nudge_provider: provider,
      last_nudge_models: models,
      last_nudge_latency_ms: latencyMs,
      last_nudge_language: res.headers.get("X-Nudge-Language") || "",
    };
    if (resolvedNag) {
      localPatch.nag_level = resolvedNag;
      localPatch.nag_level_label = NAG_LEVELS[resolvedNag].label;
      localPatch.last_nudge_nag_level = resolvedNag;
    }
    if (headerDueAt) localPatch.last_nudge_due_at = headerDueAt;
    if (headerVersionRaw !== null && headerVersionRaw !== "" && !Number.isNaN(Number(headerVersionRaw))) {
      localPatch.nudge_version = Number(headerVersionRaw);
    }

    updateTaskReminderLocally(taskId, localPatch);

    const wavBlob = await res.blob();
    loadingAudioTaskId = null;
    activeAudioUrl = URL.createObjectURL(wavBlob);
    activeAudio = new Audio(activeAudioUrl);
    activeAudioTaskId = taskId;
    activeAudio.onended = () => stopCurrentAudio(taskId);

    const proofTag = ` (${models.join(" + ")}${latencyMs ? ` · ${formatLatency(latencyMs)}` : ""})`;
    try {
      await activeAudio.play();
      blockedReminders.delete(taskId);
      renderTasks(currentTasks);
      if (fallbackNote) {
        showStatus(`${fallbackNote} Reminder: "${nudgeText}"${proofTag}`, "info");
      } else {
        showStatus(`Playing via Sarvam${proofTag}: "${nudgeText}"`, "ok");
      }
    } catch {
      blockedReminders.set(taskId, nudgeText || "Your reminder is ready.");
      activeAudioTaskId = null;
      renderTasks(currentTasks);
      const prefix = fallbackNote ? `${fallbackNote} ` : "";
      showStatus(`${prefix}Tap the task to hear the reminder${proofTag}: "${nudgeText}"`, "info");
    }
  } catch {
    loadingAudioTaskId = null;
    renderTasks(currentTasks);
    showStatus("Could not reach the voice service for the reminder.", "error");
  }
}

function renderTasksError() {
  taskList.setAttribute("aria-busy", "false");
  taskList.textContent = "";
  const wrap = document.createElement("div");
  wrap.className = "empty-state error-state";

  const iconBox = document.createElement("div");
  iconBox.className = "empty-icon";
  iconBox.appendChild(createSvgIcon("error"));
  wrap.appendChild(iconBox);

  const title = document.createElement("p");
  title.className = "empty-title";
  title.textContent = "Could not load saved tasks";
  wrap.appendChild(title);

  const copy = document.createElement("p");
  copy.className = "empty-copy";
  copy.textContent = "Check that the app server is running, then try again.";
  wrap.appendChild(copy);

  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "Try again";
  retry.addEventListener("click", loadTasks);
  wrap.appendChild(retry);

  taskList.appendChild(wrap);
}

function formatProvenanceLabel(task) {
  const provider = task.last_nudge_provider || "";
  const models = Array.isArray(task.last_nudge_models) ? task.last_nudge_models : [];
  const ms = task.last_nudge_latency_ms;
  if (provider === "sarvam") {
    const m = models.length ? models.join(" + ") : "bulbul:v3";
    return { cls: "is-sarvam", text: `Sarvam · ${m}${ms ? ` · ${formatLatency(ms)}` : ""}` };
  }
  if (provider === "browser-fallback") {
    return { cls: "is-fallback", text: "Browser fallback (no key)" };
  }
  if (provider === "seed") {
    return { cls: "", text: "Sample task" };
  }
  if (provider === "error") {
    return { cls: "is-fallback", text: "Last call failed" };
  }
  return null;
}

function renderTasks(tasks) {
  currentTasks = tasks;
  updateStats(tasks);
  if (typeof renderDialPins === "function") renderDialPins(tasks);
  const now = Date.now();
  const visible = filterTasks(tasks);
  taskList.setAttribute("aria-busy", "false");
  taskList.textContent = "";

  if (!tasks.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";

    const iconBox = document.createElement("div");
    iconBox.className = "empty-icon";
    iconBox.appendChild(createSvgIcon("bell"));
    empty.appendChild(iconBox);

    const eyebrow = document.createElement("p");
    eyebrow.className = "empty-eyebrow";
    eyebrow.textContent = "QUIET TAPE · 0 REMINDERS";
    empty.appendChild(eyebrow);

    const title = document.createElement("p");
    title.className = "empty-title";
    title.textContent = "Your voice queue is whisper-quiet.";
    empty.appendChild(title);

    const copy = document.createElement("p");
    copy.className = "empty-copy";
    copy.textContent = "Tap a Quick try phrase, speak one Tanglish or Hinglish sentence, or load 3 sample tasks to hear Kal Karunga in action.";
    empty.appendChild(copy);

    const cta = document.createElement("button");
    cta.type = "button";
    cta.className = "btn-secondary";
    cta.textContent = "Load 3 sample tasks";
    cta.addEventListener("click", seedTasks);
    empty.appendChild(cta);

    taskList.appendChild(empty);
    return;
  }

  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const eyebrow = document.createElement("p");
    eyebrow.className = "empty-eyebrow";
    eyebrow.textContent = `FILTER · ${activeFilter.toUpperCase()}`;
    empty.appendChild(eyebrow);
    const title = document.createElement("p");
    title.className = "empty-title";
    title.textContent =
      activeFilter === "due"
        ? "Nothing overdue right now — smooth sailing."
        : activeFilter === "done"
          ? "No stamped-done tasks yet."
          : `No ${activeFilter} tasks right now.`;
    empty.appendChild(title);
    const copy = document.createElement("p");
    copy.className = "empty-copy";
    copy.textContent = "Switch filter tabs to peek at the rest of your voice queue.";
    empty.appendChild(copy);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-quiet";
    btn.textContent = "Show all tasks";
    btn.addEventListener("click", () => setFilter("all"));
    empty.appendChild(btn);
    taskList.appendChild(empty);
    return;
  }

  for (const task of visible) {
    const dueMs = parseLocalDueMs(task.due_at);
    const isDue = !task.done && !Number.isNaN(dueMs) && dueMs <= now;
    const blockedText = blockedReminders.get(task.id);
    const isPlaying = activeAudioTaskId === task.id;
    const isLoadingAudio = loadingAudioTaskId === task.id;
    const isBusy = busyTaskActions.has(task.id);

    const card = document.createElement("article");
    let cardClass = "task";
    if (task.done) cardClass += " is-done";
    else if (isDue) cardClass += " is-due";
    if (blockedText && !task.done) cardClass += " is-blocked";
    card.className = cardClass;
    card.dataset.taskId = task.id;

    if (blockedText && !task.done) {
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Tap to hear reminder for ${task.text}`);
      card.addEventListener("click", (event) => {
        if (event.target.closest("button") || event.target.closest("select")) return;
        playNudge(task.id);
      });
      card.addEventListener("keydown", (event) => {
        if (event.target.closest("button") || event.target.closest("select")) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          playNudge(task.id);
        }
      });
    }

    const top = document.createElement("div");
    top.className = "task-top";

    const textEl = document.createElement("div");
    textEl.className = "task-text";
    textEl.textContent = task.text;
    top.appendChild(textEl);

    const badge = document.createElement("span");
    if (task.done) {
      badge.className = "badge badge-done";
      badge.textContent = "Done";
    } else if (isDue) {
      badge.className = "badge badge-due";
      badge.textContent = "Time is up";
    } else {
      badge.className = "badge badge-upcoming";
      badge.textContent = "Scheduled";
    }
    top.appendChild(badge);
    card.appendChild(top);

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const dueChip = document.createElement("span");
    dueChip.className = "meta-chip";
    dueChip.appendChild(createSvgIcon("clock"));
    const dueLabelSpan = document.createElement("span");
    dueLabelSpan.textContent = formatDueDisplay(task.due_at);
    dueChip.appendChild(dueLabelSpan);
    meta.appendChild(dueChip);

    const countdown = formatCountdown(task.due_at, task.done);
    if (countdown) {
      const cdChip = document.createElement("span");
      cdChip.className = isDue ? "meta-countdown is-overdue" : "meta-countdown";
      cdChip.textContent = countdown;
      meta.appendChild(cdChip);
    }

    const langSelect = document.createElement("select");
    langSelect.className = "card-lang-select";
    langSelect.setAttribute("aria-label", `Reminder language for ${task.text}`);
    langSelect.disabled = isBusy;
    for (const lang of availableLanguages) {
      const opt = document.createElement("option");
      opt.value = lang.key;
      opt.textContent = lang.label;
      if (lang.key === task.reminder_language) opt.selected = true;
      langSelect.appendChild(opt);
    }
    langSelect.addEventListener("change", () => changeTaskLanguage(task.id, langSelect.value));
    meta.appendChild(langSelect);

    if (task.snooze_count > 0) {
      const snoozeChip = document.createElement("span");
      snoozeChip.className = "meta-snooze";
      snoozeChip.textContent = `Snoozed ${task.snooze_count}x`;
      meta.appendChild(snoozeChip);
    }

    const taskNag = task.nag_level || "firm";
    const nagChip = document.createElement("span");
    nagChip.className = `meta-nag is-${taskNag}`;
    nagChip.textContent = task.nag_level_label || (taskNag === "full" ? "Full Nag" : taskNag === "gentle" ? "Gentle" : "Firm");
    meta.appendChild(nagChip);

    card.appendChild(meta);

    if (task.last_nudge_text) {
      const box = document.createElement("div");
      box.className = "reminder-box";

      const labelRow = document.createElement("div");
      labelRow.className = "reminder-label-row";

      const labelEl = document.createElement("div");
      labelEl.className = "reminder-label";
      labelEl.textContent = "Spoken reminder words";
      labelRow.appendChild(labelEl);

      const prov = formatProvenanceLabel(task);
      if (prov) {
        const pChip = document.createElement("span");
        pChip.className = `provenance-chip ${prov.cls}`;
        pChip.textContent = prov.text;
        labelRow.appendChild(pChip);
      }

      box.appendChild(labelRow);

      const wordsEl = document.createElement("div");
      wordsEl.className = "reminder-words";
      wordsEl.textContent = task.last_nudge_text;
      box.appendChild(wordsEl);

      card.appendChild(box);
    }

    if (task.last_nudge_note) {
      const fallbackEl = document.createElement("div");
      fallbackEl.className = "fallback-note";
      fallbackEl.textContent = task.last_nudge_note;
      card.appendChild(fallbackEl);
    }

    if (blockedText && !task.done) {
      const note = document.createElement("div");
      note.className = "blocked-note";
      note.textContent = "Tap this task card to play the reminder.";
      card.appendChild(note);
    }

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const nudgeBtn = document.createElement("button");
    nudgeBtn.type = "button";
    nudgeBtn.className = isPlaying ? "btn-nudge is-playing" : "btn-nudge";
    nudgeBtn.disabled = isLoadingAudio || isBusy;
    if (isLoadingAudio) nudgeBtn.setAttribute("aria-busy", "true");
    nudgeBtn.appendChild(createSvgIcon(isPlaying ? "stop" : "speaker"));
    const nudgeTextSpan = document.createElement("span");
    nudgeTextSpan.textContent = isLoadingAudio ? "Loading…" : isPlaying ? "Stop" : "Nudge";
    nudgeBtn.appendChild(nudgeTextSpan);
    nudgeBtn.addEventListener("click", () => playNudge(task.id));
    actions.appendChild(nudgeBtn);

    if (!task.done) {
      const snoozeBtn = document.createElement("button");
      snoozeBtn.type = "button";
      snoozeBtn.className = "btn-snooze";
      snoozeBtn.disabled = isBusy;
      snoozeBtn.appendChild(createSvgIcon("clock"));
      const snoozeTextSpan = document.createElement("span");
      snoozeTextSpan.textContent = "Snooze +10m";
      snoozeBtn.appendChild(snoozeTextSpan);
      snoozeBtn.addEventListener("click", () => updateTaskAction(task.id, "snooze"));
      actions.appendChild(snoozeBtn);

      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "btn-done";
      doneBtn.disabled = isBusy;
      doneBtn.appendChild(createSvgIcon("check"));
      const doneTextSpan = document.createElement("span");
      doneTextSpan.textContent = "Done";
      doneBtn.appendChild(doneTextSpan);
      doneBtn.addEventListener("click", () => updateTaskAction(task.id, "done"));
      actions.appendChild(doneBtn);
    } else {
      const reopenBtn = document.createElement("button");
      reopenBtn.type = "button";
      reopenBtn.className = "btn-done";
      reopenBtn.disabled = isBusy;
      reopenBtn.appendChild(createSvgIcon("undo"));
      const reopenTextSpan = document.createElement("span");
      reopenTextSpan.textContent = "Reopen";
      reopenBtn.appendChild(reopenTextSpan);
      reopenBtn.addEventListener("click", () => updateTaskAction(task.id, "reopen"));
      actions.appendChild(reopenBtn);
    }

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-delete";
    delBtn.disabled = isBusy;
    delBtn.setAttribute("aria-label", `Delete ${task.text}`);
    delBtn.title = "Delete task";
    delBtn.appendChild(createSvgIcon("trash"));
    delBtn.addEventListener("click", () => deleteTask(task.id));
    actions.appendChild(delBtn);

    card.appendChild(actions);
    taskList.appendChild(card);
  }
}

function setFilter(next) {
  activeFilter = next;
  filterTabs.forEach((btn) => {
    const selected = btn.dataset.filter === next;
    btn.classList.toggle("is-active", selected);
    btn.setAttribute("aria-selected", selected ? "true" : "false");
  });
  renderTasks(currentTasks);
}

async function loadTasks() {
  try {
    const res = await fetch("/api/tasks");
    if (!res.ok) {
      renderTasksError();
      return;
    }
    const tasks = await res.json();
    renderTasks(tasks);
  } catch {
    showStatus("Could not load saved tasks.", "error");
    renderTasksError();
  }
}

async function seedTasks() {
  seedBtn.disabled = true;
  try {
    const res = await fetch("/api/tasks/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ timezone: USER_TZ }),
    });
    if (!res.ok) {
      showStatus("Could not load sample tasks.", "error");
      return;
    }
    const data = await res.json();
    renderTasks(data.tasks || []);
    showStatus(
      data.added > 0
        ? `Loaded ${data.added} sample reminders. Switch a card's language or tap Nudge!`
        : "All sample reminders are already loaded.",
      "ok"
    );
  } catch {
    showStatus("Could not reach the server to load samples.", "error");
  } finally {
    seedBtn.disabled = false;
  }
}

async function clearDone() {
  clearDoneBtn.disabled = true;
  const prev = [...currentTasks];
  currentTasks = currentTasks.filter((t) => !t.done);
  renderTasks(currentTasks);
  try {
    const res = await fetch("/api/tasks/clear-done", { method: "POST" });
    if (!res.ok) {
      currentTasks = prev;
      renderTasks(currentTasks);
      showStatus("Could not clear completed tasks.", "error");
      return;
    }
    const data = await res.json();
    showStatus(`Cleared ${data.removed} completed task${data.removed === 1 ? "" : "s"}.`, "ok");
  } catch {
    currentTasks = prev;
    renderTasks(currentTasks);
    showStatus("Could not clear completed tasks right now.", "error");
  } finally {
    clearDoneBtn.disabled = false;
  }
}

async function changeTaskLanguage(taskId, langKey) {
  if (busyTaskActions.has(taskId)) return;
  const prev = currentTasks.map((t) => ({ ...t }));
  const langObj = availableLanguages.find((l) => l.key === langKey);
  busyTaskActions.add(taskId);
  currentTasks = currentTasks.map((t) =>
    t.id === taskId
      ? {
          ...t,
          reminder_language: langKey,
          reminder_language_label: langObj ? langObj.label : langKey,
          language_code: langObj ? langObj.code : t.language_code,
          last_nudge_text: "",
          last_nudge_note: "",
          last_nudge_provider: "",
          last_nudge_models: [],
          last_nudge_latency_ms: null,
        }
      : t
  );
  renderTasks(currentTasks);
  try {
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reminder_language: langKey }),
    });
    if (!res.ok) {
      currentTasks = prev;
      showStatus("Could not change reminder language.", "error");
      return;
    }
    const updated = await res.json();
    currentTasks = sortTasks(currentTasks.map((t) => (t.id === taskId ? updated : t)));
    showStatus(`Language set to ${updated.reminder_language_label}. Tap Nudge to hear it!`, "ok");
  } catch {
    currentTasks = prev;
    showStatus("Could not reach server to update language.", "error");
  } finally {
    busyTaskActions.delete(taskId);
    renderTasks(currentTasks);
  }
}

async function deleteTask(taskId) {
  if (busyTaskActions.has(taskId)) return;
  const prev = currentTasks.map((t) => ({ ...t }));
  busyTaskActions.add(taskId);
  stopCurrentAudio(taskId);
  blockedReminders.delete(taskId);
  currentTasks = currentTasks.filter((t) => t.id !== taskId);
  renderTasks(currentTasks);
  try {
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, { method: "DELETE" });
    if (!res.ok) {
      currentTasks = prev;
      showStatus("Could not delete task.", "error");
      return;
    }
    showStatus("Task deleted.", "info");
  } catch {
    currentTasks = prev;
    showStatus("Could not delete task right now.", "error");
  } finally {
    busyTaskActions.delete(taskId);
    renderTasks(currentTasks);
  }
}

function checkDueTasks() {
  const now = Date.now();
  let needsRerender = currentTasks.some((t) => !t.done);
  let toSpeak = null;

  for (const task of currentTasks) {
    if (task.done) continue;
    const dueMs = parseLocalDueMs(task.due_at);
    if (Number.isNaN(dueMs) || dueMs > now) continue;

    needsRerender = true;
    const key = dueKey(task);
    const recentEnough = dueMs >= pageLoadedAt - 60 * 1000;
    if (recentEnough && !spokenKeys.has(key) && !toSpeak) {
      spokenKeys.add(key);
      toSpeak = task;
    }
  }

  if (needsRerender) {
    renderTasks(currentTasks);
  }
  if (toSpeak) {
    playNudge(toSpeak.id, { auto: true });
  }
}

async function updateTaskAction(taskId, action) {
  if (busyTaskActions.has(taskId)) return;

  const previousTasks = currentTasks.map((t) => ({ ...t }));
  const target = currentTasks.find((t) => t.id === taskId);
  if (!target) return;

  busyTaskActions.add(taskId);
  stopCurrentAudio(taskId);
  blockedReminders.delete(taskId);

  if (action === "done") {
    currentTasks = sortTasks(currentTasks.map((t) => (t.id === taskId ? { ...t, done: true } : t)));
  } else if (action === "reopen") {
    currentTasks = sortTasks(currentTasks.map((t) => (t.id === taskId ? { ...t, done: false } : t)));
  } else if (action === "snooze") {
    const curMs = parseLocalDueMs(target.due_at);
    const baseMs = Number.isNaN(curMs) ? Date.now() : Math.max(curMs, Date.now());
    const nextUtcIso = new Date(baseMs + 10 * 60 * 1000).toISOString().replace(/\.000Z$/, "Z");
    currentTasks = sortTasks(
      currentTasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              due_at: nextUtcIso,
              done: false,
              snooze_count: Number(t.snooze_count || 0) + 1,
              nudge_version: Number(t.nudge_version || 0) + 1,
              last_nudge_text: "",
              last_nudge_note: "",
              last_nudge_provider: "",
              last_nudge_models: [],
              last_nudge_latency_ms: null,
              last_nudge_due_at: "",
            }
          : t
      )
    );
  }
  renderTasks(currentTasks);

  try {
    const fetchOpts =
      action === "snooze"
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ timezone: USER_TZ }),
          }
        : { method: "POST" };
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/${action}`, fetchOpts);
    if (!res.ok) {
      currentTasks = previousTasks;
      const err = await res.json().catch(() => ({}));
      showStatus(err.detail || "Could not update the task. Try again.", "error");
      return;
    }
    const updated = await res.json();
    currentTasks = sortTasks(currentTasks.map((t) => (t.id === taskId ? updated : t)));
    const msg =
      action === "snooze"
        ? "Moved ahead by 10 minutes. Spoken reminder cleared and will regenerate for the new time."
        : action === "reopen"
          ? "Task reopened."
          : "Done. Nice work.";
    showStatus(msg, "ok");
  } catch {
    currentTasks = previousTasks;
    showStatus("Could not update the task. Try again.", "error");
  } finally {
    busyTaskActions.delete(taskId);
    renderTasks(currentTasks);
  }
}

taskText.addEventListener("input", () => {
  updateCharCount();
  updateActiveQuickChip();
  if (parseTimer) clearTimeout(parseTimer);
  parseTimer = setTimeout(() => {
    detectTimeWords(taskText.value);
  }, 200);
});

dueAt.addEventListener("change", () => {
  if (!timeHint.hidden) {
    showTimeHint("Your chosen time is set.");
  }
});

taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = taskText.value.trim();
  if (!text) {
    showStatus("Enter or speak a task first.", "error");
    taskText.focus();
    return;
  }
  if (!dueAt.value) {
    showStatus("Pick a due time.", "error");
    dueAt.focus();
    return;
  }

  saveBtn.disabled = true;
  saveBtn.setAttribute("aria-busy", "true");
  saveLabel.textContent = "Saving…";
  try {
    const dueUtcIso = localInputToUtcIso(dueAt.value, USER_TZ);
    const langObj = availableLanguages.find((l) => l.key === reminderLanguage.value);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        due_at: dueUtcIso,
        timezone: USER_TZ,
        reminder_language: reminderLanguage.value,
        language_code: langObj ? langObj.code : undefined,
        nag_level: activeNagLevel,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showStatus(data.detail || "Could not save task.", "error");
      return;
    }
    const savedDueMs = parseLocalDueMs(data.due_at);
    if (!Number.isNaN(savedDueMs) && savedDueMs <= Date.now()) {
      spokenKeys.add(dueKey(data));
    }
    taskText.value = "";
    updateCharCount();
    updateActiveQuickChip();
    setDefaultDueTime();
    currentTasks = sortTasks([data, ...currentTasks]);
    if (activeFilter === "done") setFilter("all");
    else renderTasks(currentTasks);
    await playNudge(data.id);
  } catch {
    showStatus("Could not save task right now. Try again.", "error");
  } finally {
    saveBtn.disabled = false;
    saveBtn.setAttribute("aria-busy", "false");
    saveLabel.textContent = "Save & Play Nudge";
  }
});

recordBtn.addEventListener("click", toggleRecording);
seedBtn.addEventListener("click", seedTasks);
clearDoneBtn.addEventListener("click", clearDone);
verifyBtn.addEventListener("click", verifyPipeline);
refreshStatusBtn.addEventListener("click", loadEngineStatus);
filterTabs.forEach((btn) => btn.addEventListener("click", () => setFilter(btn.dataset.filter)));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
    } else if (activeAudioTaskId !== null) {
      stopCurrentAudio();
      showStatus("Playback stopped.", "info");
    }
    return;
  }

  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
    event.preventDefault();
    taskForm.requestSubmit();
    return;
  }

  if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (!["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
      event.preventDefault();
      taskText.focus();
    }
  }
});

// ======================================================
// KAL KARUNGA SIGNATURE UI: 24H VOICE DIAL, LANGUAGE RAIL, NAG METER & REAL STREAK
// ======================================================
const LANGUAGE_RAIL_ITEMS = [
  { key: "tanglish", native: "Tanglish", label: "Tanglish", code: "ta-IN", phrase: "Naalaiku kaalaila amma ku call pannanum" },
  { key: "hinglish", native: "Hinglish", label: "Hinglish", code: "hi-IN", phrase: "Kal shaam 6 baje gym jana hai" },
  { key: "ta", native: "தமிழ்", label: "Tamil", code: "ta-IN", phrase: "Naalaiku kaalaila amma ku call pannanum" },
  { key: "hi", native: "हिन्दी", label: "Hindi", code: "hi-IN", phrase: "Kal shaam 6 baje gym jana hai" },
  { key: "te", native: "తెలుగు", label: "Telugu", code: "te-IN", phrase: "Kal dopahar 2 baje project demo hai" },
  { key: "kn", native: "ಕನ್ನಡ", label: "Kannada", code: "kn-IN", phrase: "Drink water in 15 minutes" },
  { key: "ml", native: "മലയാളം", label: "Malayalam", code: "ml-IN", phrase: "Call amma at 7 pm" },
  { key: "bn", native: "বাংলা", label: "Bengali", code: "bn-IN", phrase: "Aaj raat 9 baje bill bharna hai" },
  { key: "mr", native: "मराठी", label: "Marathi", code: "mr-IN", phrase: "Buy milk tomorrow morning" },
  { key: "gu", native: "ગુજરાતી", label: "Gujarati", code: "gu-IN", phrase: "Take medicine raat 10 baje" },
  { key: "pa", native: "ਪੰਜਾਬੀ", label: "Punjabi", code: "pa-IN", phrase: "Walk in half an hour" },
  { key: "od", native: "ଓଡ଼ିଆ", label: "Odia", code: "od-IN", phrase: "Read book today evening" },
];

const NAG_LEVELS = {
  gentle: {
    label: "Gentle",
    preview: "Gentle nudge: calm wording & 0.92× Bulbul pace. Saved per task and sent to Sarvam.",
  },
  firm: {
    label: "Firm",
    preview: "Firm nudge: direct start-now wording & 1.0× Bulbul pace. Saved per task and sent to Sarvam.",
  },
  full: {
    label: "Full Nag",
    preview: "Full Nag: urgent alert wording & 1.12× Bulbul pace + rapid ring pulse. Saved per task and sent to Sarvam.",
  },
};

let activeNagLevel = "firm";

const liveClockPill = document.getElementById("liveClockPill");
const tzBadge = document.getElementById("tzBadge");
const dialCard = document.querySelector(".dial-card");
const dialTicks = document.getElementById("dialTicks");
const dialNowHand = document.getElementById("dialNowHand");
const dialNowDot = document.getElementById("dialNowDot");
const dialPins = document.getElementById("dialPins");
const dialSummary = document.getElementById("dialSummary");
const dialInspectorText = document.getElementById("dialInspectorText");
const inspectorDot = document.getElementById("inspectorDot");
const ringMicBtn = document.getElementById("ringMicBtn");
const ringMicLabel = document.getElementById("ringMicLabel");
const languageRail = document.getElementById("languageRail");
const activeLangBadge = document.getElementById("activeLangBadge");
const streakCard = document.getElementById("streakCard");
const streakValue = document.getElementById("streakValue");
const streakNote = document.getElementById("streakNote");
const streakBadge = document.getElementById("streakBadge");
const streakBar = document.getElementById("streakBar");
const nagButtons = Array.from(document.querySelectorAll(".nag-btn"));
const nagPreview = document.getElementById("nagPreview");
const heroDemoBtn = document.getElementById("heroDemoBtn");
const jumpComposeCta = document.getElementById("jumpComposeCta");

function readSavedNag() {
  try {
    const val = localStorage.getItem(NAG_PREF_KEY);
    return val && NAG_LEVELS[val] ? val : "firm";
  } catch {
    return "firm";
  }
}

function readSavedLanguage() {
  try {
    const val = localStorage.getItem(LANG_PREF_KEY);
    return val && LANGUAGE_RAIL_ITEMS.some((item) => item.key === val) ? val : null;
  } catch {
    return null;
  }
}

function setActiveLanguage(langKey, options = {}) {
  const { userPicked = false, persist = true } = options;
  const item = LANGUAGE_RAIL_ITEMS.find((entry) => entry.key === langKey);
  if (!item) return;
  if (reminderLanguage) reminderLanguage.value = item.key;
  if (userPicked) userPickedLanguage = true;
  if (persist) {
    try {
      localStorage.setItem(LANG_PREF_KEY, item.key);
    } catch {
      // Ignore storage privacy mode
    }
  }
  syncActiveLanguageRail();
}

function setNagLevel(level) {
  if (!NAG_LEVELS[level]) return;
  activeNagLevel = level;
  try {
    localStorage.setItem(NAG_PREF_KEY, level);
  } catch {
    // Ignore storage privacy mode
  }
  if (dialCard) dialCard.dataset.nag = level;
  if (nagPreview) nagPreview.textContent = NAG_LEVELS[level].preview;
  nagButtons.forEach((btn) => {
    const active = btn.dataset.nag === level;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-checked", active ? "true" : "false");
  });
}

function syncRingMicState(recording, labelText) {
  if (!ringMicBtn) return;
  ringMicBtn.classList.toggle("is-recording", Boolean(recording));
  ringMicBtn.setAttribute("aria-pressed", recording ? "true" : "false");
  if (ringMicLabel && labelText) ringMicLabel.textContent = labelText;
}

function buildDialTicks() {
  if (!dialTicks || dialTicks.childNodes.length) return;
  const ns = "http://www.w3.org/2000/svg";
  for (let h = 0; h < 24; h++) {
    const angle = (h / 24) * Math.PI * 2 - Math.PI / 2;
    const isMajor = h % 6 === 0;
    const rOuter = 142;
    const rInner = isMajor ? 123 : h % 3 === 0 ? 128 : 134;
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", (210 + Math.cos(angle) * rInner).toFixed(1));
    line.setAttribute("y1", (210 + Math.sin(angle) * rInner).toFixed(1));
    line.setAttribute("x2", (210 + Math.cos(angle) * rOuter).toFixed(1));
    line.setAttribute("y2", (210 + Math.sin(angle) * rOuter).toFixed(1));
    line.setAttribute("stroke", "#1B140E");
    line.setAttribute("stroke-width", isMajor ? "2.6" : "1.3");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("opacity", isMajor ? "0.9" : "0.4");
    dialTicks.appendChild(line);
  }
}

function updateLiveClock() {
  const now = new Date();
  if (tzBadge) tzBadge.textContent = USER_TZ;
  if (liveClockPill) {
    liveClockPill.textContent = now.toLocaleTimeString([], {
      timeZone: USER_TZ,
      hour: "numeric",
      minute: "2-digit",
    });
  }
  const p = getTzParts(now, USER_TZ);
  const frac = (p.hour + p.minute / 60 + p.second / 3600) / 24;
  const angle = frac * Math.PI * 2 - Math.PI / 2;
  const hx = (210 + Math.cos(angle) * 114).toFixed(1);
  const hy = (210 + Math.sin(angle) * 114).toFixed(1);
  if (dialNowHand) {
    dialNowHand.setAttribute("x2", hx);
    dialNowHand.setAttribute("y2", hy);
  }
  if (dialNowDot) {
    dialNowDot.setAttribute("cx", hx);
    dialNowDot.setAttribute("cy", hy);
  }
}

function renderDialPins(tasks) {
  if (!dialPins) return;
  dialPins.textContent = "";
  const now = Date.now();
  let activeCount = 0;
  let dueCount = 0;

  tasks.forEach((task, idx) => {
    const dueMs = parseLocalDueMs(task.due_at);
    const isDone = Boolean(task.done);
    const isDue = !isDone && !Number.isNaN(dueMs) && dueMs <= now;
    if (!isDone) activeCount += 1;
    if (isDue) dueCount += 1;
    if (Number.isNaN(dueMs)) return;

    const p = getTzParts(dueMs, USER_TZ);
    const frac = (p.hour + p.minute / 60) / 24;
    const angle = frac * Math.PI * 2 - Math.PI / 2;
    // Matches r=132 inside 420x420 SVG (31.4%) staggered cleanly to 25.6% for crowded hours
    const radiusPct = idx % 2 === 0 ? 31.4 : 25.6;
    const xPct = 50 + Math.cos(angle) * radiusPct;
    const yPct = 50 + Math.sin(angle) * radiusPct;

    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = `dial-pin${isDone ? " is-done" : isDue ? " is-due" : ""}`;
    pin.style.left = `${xPct.toFixed(2)}%`;
    pin.style.top = `${yPct.toFixed(2)}%`;
    pin.textContent = String(idx + 1);
    const labelTime = new Date(dueMs).toLocaleTimeString([], {
      timeZone: USER_TZ,
      hour: "numeric",
      minute: "2-digit",
    });
    pin.setAttribute("title", `${task.text} (${labelTime})`);
    pin.setAttribute("aria-label", `Task ${idx + 1}: ${task.text} at ${labelTime}`);
    pin.addEventListener("click", () => {
      if (dialInspectorText) {
        const statusWord = isDone ? "Done" : isDue ? "DUE NOW" : formatCountdown(task.due_at, false);
        dialInspectorText.textContent = `${labelTime} · ${task.text} (${statusWord})`;
      }
      if (inspectorDot) {
        inspectorDot.style.background = isDone ? "#CBEAE3" : isDue ? "#E04F33" : "#FF9F1C";
      }
      const card = document.querySelector(`.task[data-task-id="${CSS.escape(task.id)}"]`);
      if (card) {
        document.querySelectorAll(".task.is-highlighted").forEach((el) => el.classList.remove("is-highlighted"));
        card.classList.add("is-highlighted");
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => card.classList.remove("is-highlighted"), 1800);
      }
    });
    dialPins.appendChild(pin);
  });

  if (dialSummary) {
    dialSummary.textContent = `${activeCount} scheduled · ${dueCount} due`;
  }
  if (dialInspectorText && tasks.length === 0) {
    dialInspectorText.textContent =
      "Tap the center mic to speak, or load samples to see tasks pinned around your day.";
  } else if (dialInspectorText && dueCount > 0) {
    dialInspectorText.textContent = `${dueCount} reminder${dueCount === 1 ? " is" : "s are"} pulsing due on your ring right now — tap a red pin or press Nudge.`;
  }
}

function updateStreakCard(tasks) {
  if (!streakCard || !streakValue || !streakNote || !streakBar) return;
  const total = tasks.length;
  const doneCount = tasks.filter((t) => Boolean(t.done)).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  streakCard.classList.toggle("is-lit", doneCount > 0);
  streakValue.textContent = doneCount === 1 ? "1 done" : `${doneCount} done`;
  streakBar.style.width = `${pct}%`;

  if (total === 0) {
    if (streakBadge) streakBadge.textContent = "EMPTY QUEUE";
    streakNote.textContent = "No tasks saved yet — finish your first reminder to light the flame.";
  } else if (doneCount === 0) {
    if (streakBadge) streakBadge.textContent = `${total} PENDING`;
    streakNote.textContent = "Complete your first reminder to light the flame (real queue count).";
  } else {
    const snoozedDone = tasks.filter((t) => t.done && Number(t.snooze_count || 0) > 0).length;
    const cleanDone = doneCount - snoozedDone;
    if (streakBadge) streakBadge.textContent = `${pct}% CLEARED`;
    streakNote.textContent = `${cleanDone} finished without snooze · from your saved tasks.`;
  }
}

function syncActiveLanguageRail() {
  const current = reminderLanguage ? reminderLanguage.value : "hinglish";
  const found = LANGUAGE_RAIL_ITEMS.find((item) => item.key === current);
  if (activeLangBadge && found) {
    activeLangBadge.textContent = `${found.label} · ${found.code}`;
  }
  if (!languageRail) return;
  languageRail.querySelectorAll(".lang-chip").forEach((chip) => {
    const active = chip.dataset.lang === current;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

function renderLanguageRail() {
  if (!languageRail) return;
  languageRail.textContent = "";
  for (const item of LANGUAGE_RAIL_ITEMS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-chip";
    btn.dataset.lang = item.key;
    btn.setAttribute("aria-pressed", "false");

    const nativeSpan = document.createElement("span");
    nativeSpan.className = "lang-native";
    nativeSpan.textContent = item.native;

    const codeSpan = document.createElement("span");
    codeSpan.className = "lang-code-sub";
    codeSpan.textContent = item.key === "tanglish" || item.key === "hinglish" ? item.code : item.label;

    btn.appendChild(nativeSpan);
    btn.appendChild(codeSpan);
    btn.addEventListener("click", async () => {
      setActiveLanguage(item.key, { userPicked: true, persist: true });
      taskText.value = item.phrase;
      updateCharCount();
      updateActiveQuickChip();
      await detectTimeWords(item.phrase);
      showStatus(
        `${item.label} voice selected with sample phrase. Edit or speak your own, then Save & Play Nudge.`,
        "info"
      );
      const comp = document.getElementById("composerSection");
      if (comp) comp.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    languageRail.appendChild(btn);
  }
  syncActiveLanguageRail();
}

nagButtons.forEach((btn) => {
  btn.addEventListener("click", () => setNagLevel(btn.dataset.nag));
});

if (ringMicBtn) {
  ringMicBtn.addEventListener("click", () => {
    toggleRecording();
  });
}

if (heroDemoBtn) {
  heroDemoBtn.addEventListener("click", async () => {
    taskText.value = "Amma ku call pannanum in 15 seconds";
    setActiveLanguage("ta", { userPicked: true, persist: true });
    updateCharCount();
    updateActiveQuickChip();
    await detectTimeWords(taskText.value);
    const comp = document.getElementById("composerSection");
    if (comp) comp.scrollIntoView({ behavior: "smooth", block: "start" });
    showStatus("15-second demo loaded. Tap Save & Play Nudge and watch the ring!", "info");
    setTimeout(() => taskText.focus({ preventScroll: true }), 260);
  });
}

if (jumpComposeCta) {
  jumpComposeCta.addEventListener("click", () => {
    setTimeout(() => taskText.focus({ preventScroll: true }), 260);
  });
}

reminderLanguage.addEventListener("change", () => {
  setActiveLanguage(reminderLanguage.value, { userPicked: true, persist: true });
});

async function init() {
  buildDialTicks();
  updateLiveClock();
  setInterval(updateLiveClock, 15000);
  setNagLevel(readSavedNag());
  renderLanguageRail();
  const savedLang = readSavedLanguage();
  if (savedLang) {
    setActiveLanguage(savedLang, { userPicked: true, persist: false });
  } else {
    syncActiveLanguageRail();
  }
  renderQuickChips();
  setDefaultDueTime();
  updateCharCount();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
  }
  try {
    const cfgRes = await fetch("/api/config");
    if (cfgRes.ok) {
      const cfg = await cfgRes.json();
      if (Array.isArray(cfg.languages) && cfg.languages.length) {
        availableLanguages = cfg.languages;
      }
      sarvamConfigured = Boolean(cfg.sarvam_configured);
    }
  } catch {
    // Will reflect offline in engine status load
  }
  await Promise.all([loadTasks(), loadEngineStatus()]);
  checkDueTasks();
  setInterval(checkDueTasks, 3000);
}

init();
