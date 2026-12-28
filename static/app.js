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
  const base = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return includeSeconds ? `${base}:${pad(date.getSeconds())}` : base;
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
        reminderLanguage.value = item.lang;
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
      body: JSON.stringify({ text: cleaned }),
    });
    if (!res.ok || seq !== parseSeq) return;
    const data = await res.json();
    if (seq !== parseSeq) return;
    if (data.found && data.due_at) {
      dueAt.value = data.due_at;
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

    const ext = actualType.includes("mp4") ? "m4a" : actualType.includes("ogg") ? "ogg" : "webm";
    const blob = new Blob(audioChunks, { type: actualType });
    await transcribeAudio(blob, `task.${ext}`);

    recordBtn.disabled = false;
    recordBtn.setAttribute("aria-busy", "false");
    recHint.textContent = DEFAULT_REC_HINT;
  };

  mediaRecorder.start();
  recordStartMs = Date.now();
  voicePanel.classList.add("is-recording");
  recordBtn.classList.add("recording");
  recordBtn.setAttribute("aria-pressed", "true");
  recordLabel.textContent = "Stop Recording";
  recTimer.textContent = "0s";
  recHint.textContent = "Recording… tap Stop Recording (or press Esc) when done.";
  timerInterval = setInterval(() => {
    const sec = Math.floor((Date.now() - recordStartMs) / 1000);
    recTimer.textContent = `${sec}s`;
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
      reminderLanguage.value = "tanglish";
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
    });
    loadEngineStatus();

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const task = currentTasks.find((t) => t.id === taskId);
      if (err.nudge_text) {
        updateTaskReminderLocally(taskId, {
          last_nudge_text: err.nudge_text,
          last_nudge_note: err.fallback_note || "",
          last_nudge_provider: err.provider || (res.status === 503 ? "browser-fallback" : "error"),
          last_nudge_models: err.models || [],
          last_nudge_latency_ms: err.latency_ms ?? 0,
        });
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

    updateTaskReminderLocally(taskId, {
      last_nudge_text: nudgeText,
      last_nudge_note: fallbackNote,
      last_nudge_provider: provider,
      last_nudge_models: models,
      last_nudge_latency_ms: latencyMs,
      last_nudge_language: res.headers.get("X-Nudge-Language") || "",
    });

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
    const res = await fetch("/api/tasks/seed", { method: "POST" });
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
    const nextIso = formatDueIso(new Date(baseMs + 10 * 60 * 1000));
    currentTasks = sortTasks(
      currentTasks.map((t) =>
        t.id === taskId
          ? { ...t, due_at: nextIso, done: false, snooze_count: Number(t.snooze_count || 0) + 1 }
          : t
      )
    );
  }
  renderTasks(currentTasks);

  try {
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/${action}`, {
      method: "POST",
    });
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
        ? "Moved ahead by 10 minutes. I will remind you then."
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

reminderLanguage.addEventListener("change", () => {
  userPickedLanguage = true;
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
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        due_at: dueAt.value,
        reminder_language: reminderLanguage.value,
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
    userPickedLanguage = false;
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
// STUDIO LENS, JOURNEY STEPPER & INTERACTIVE LOOP TRACE
// ======================================================
const STUDIO_LENSES = {
  tanglish: {
    lang: "ta",
    phrase: "Naalaiku kaalaila amma ku call pannanum",
    hook: "Speak one everyday sentence — Kal Karunga parses the due time, translates it with Mayura, and speaks it back aloud with Bulbul so it actually gets done.",
    stripLabel: 'Try “naalaiku kaalaila amma ku call pannanum”',
    stripNote: "Tanglish → Tamil · Bulbul v3 voice out",
    tokens: ["Tanglish audio", "09:00 AM", "ta-IN script", "WAV · 24kHz", "Done or +10m"],
    outputs: [
      'POST /api/transcribe -> { transcript: "naalaiku kaalaila amma ku call pannanum", language_code: "ta-IN", model: "saaras:v4" }',
      'POST /api/parse-time -> { found: true, due_at: "tomorrow 09:00", note: "I heard naalaiku kaalaila. Time is set." }',
      'Mayura v1 -> "நாளை காலையில் அம்மாவுக்கு போன் செய்ய நினைவூட்டல்." (fallback to original text if Mayura fails)',
      'Bulbul v3 -> audio/wav stream returned with X-Nudge-Models + X-Nudge-Latency-Ms headers (or browser voice if no key)',
      'POST /api/tasks/{id}/done marks stamped mint; /snooze pushes due_at ahead by +10m and increments snooze_count.',
    ],
  },
  hinglish: {
    lang: "hi",
    phrase: "Kal shaam 6 baje gym jana hai",
    hook: "Think in Hinglish, skip the English date-picker dance — Kal Karunga spots “kal shaam 6 baje”, rewrites it cleanly with Mayura, and speaks a warm Hindi nudge.",
    stripLabel: 'Try “kal shaam 6 baje gym jana hai”',
    stripNote: "Hinglish → Hindi · auto-time set",
    tokens: ["Hinglish audio", "06:00 PM", "hi-IN script", "WAV · 24kHz", "Done or +10m"],
    outputs: [
      'POST /api/transcribe -> { transcript: "kal shaam 6 baje gym jana hai", language_code: "hi-IN", model: "saaras:v4" }',
      'POST /api/parse-time -> { found: true, due_at: "tomorrow 18:00", note: "I heard kal shaam 6 baje. Time is set." }',
      'Mayura v1 -> "कल शाम 6 बजे जिम जाने का समय हो गया है।" (polite reminder phrasing)',
      'Bulbul v3 -> audio/wav stream played automatically when the due clock hits zero',
      'Tap Done to close the loop, or Snooze +10m to push it ten minutes ahead without losing your voice nudge.',
    ],
  },
  demo15: {
    lang: "ta",
    phrase: "Amma ku call pannanum in 15 seconds",
    hook: "Want to hear the full live Sarvam loop in 15 seconds? Load this quick phrase, tap Save & Play Nudge, and keep this tab open as the countdown fires.",
    stripLabel: 'Load 15s demo “Amma ku call pannanum in 15 seconds”',
    stripNote: "Fires in 15s · great for live demos",
    tokens: ["Live 15s mic", "Now + 15s", "ta-IN script", "Auto-plays", "Done or +10m"],
    outputs: [
      'Quick-try loads the phrase directly (or speak it into Saaras v4) with language set to Tamil.',
      'POST /api/parse-time -> { found: true, due_at: "now + 15 seconds", note: "Scheduled 15 seconds from now." }',
      'Mayura v1 translates the short nudge cleanly into natural spoken Tamil script.',
      'Bulbul v3 generates fresh WAV audio and plays it as soon as the 15s countdown reaches due now.',
      'One tap on Done stamps the card mint; Snooze +10m pushes the reminder ten minutes forward.',
    ],
  },
};

const TRACE_STEPS = [
  {
    eyebrow: "STEP 1 · SAARAS (SPEECH IN)",
    hubStage: "Saaras v4",
    hubToken: "Audio In",
    modelBadge: "saaras:v4",
    badgeClass: "mono-pill is-coral",
    caption:
      "You speak naturally in Tanglish, Hinglish, or English. Saaras listens to the recorded clip and outputs a clean transcript plus the detected Indian language code without forcing formal English spelling.",
    prompt: "What does Saaras hand to the next stage?",
  },
  {
    eyebrow: "STEP 2 · TIME-WORD PARSER (AUTO CLOCK)",
    hubStage: "Time Parse",
    hubToken: "Auto Due",
    modelBadge: "time_words.py",
    badgeClass: "mono-pill is-yellow",
    caption:
      "Before you touch a date picker, Kal Karunga's deterministic parser reads cues like “naalaiku kaalaila”, “kal shaam 6 baje”, or “in 15 seconds” and fills the due time automatically.",
    prompt: "How does it avoid wrong dates on past times?",
  },
  {
    eyebrow: "STEP 3 · MAYURA (TRANSLATE)",
    hubStage: "Mayura v1",
    hubToken: "12 Languages",
    modelBadge: "mayura:v1",
    badgeClass: "mono-pill is-yellow",
    caption:
      "When it is time to nudge, Mayura rewrites your reminder text into your chosen Indian language (Hindi, Tamil, Telugu, Bengali, Kannada, and 7 more). If translation fails, the original words still speak.",
    prompt: "What happens if Mayura is temporarily down?",
  },
  {
    eyebrow: "STEP 4 · BULBUL (VOICE OUT)",
    hubStage: "Bulbul v3",
    hubToken: "Audio Out",
    modelBadge: "bulbul:v3",
    badgeClass: "mono-pill is-mint",
    caption:
      "Bulbul turns those localized reminder words into natural spoken audio streamed directly from /api/tasks/{id}/nudge with latency & model provenance headers (or browser voice fallback when no key is set).",
    prompt: "How does the UI prove Sarvam actually ran?",
  },
  {
    eyebrow: "STEP 5 · DONE / SNOOZE (TOMORROW LOOP)",
    hubStage: "Your Choice",
    hubToken: "Done / +10m",
    modelBadge: "Action Loop",
    badgeClass: "mono-pill is-mint",
    caption:
      "Once the voice nudge plays, you close the loop in one tap: mark Done to stamp it complete, or Snooze +10m to move the due clock forward and stay on track without retyping anything.",
    prompt: "What state changes on Done vs Snooze?",
  },
];

let activeLens = "tanglish";
let activeTraceStep = 0;
let traceRevealOpen = false;

const lensPills = Array.from(document.querySelectorAll(".lens-pill"));
const journeySteps = Array.from(document.querySelectorAll(".journey-step"));
const ringNodes = Array.from(document.querySelectorAll(".ring-node"));
const traceDots = Array.from(document.querySelectorAll(".trace-dot"));
const heroHook = document.getElementById("heroHook");
const heroSpeakCta = document.getElementById("heroSpeakCta");
const heroSpeakLabel = document.getElementById("heroSpeakLabel");
const heroStripNote = document.getElementById("heroStripNote");
const tracePhraseChip = document.getElementById("tracePhraseChip");
const traceStepBadge = document.getElementById("traceStepBadge");
const ringProgressArc = document.getElementById("ringProgressArc");
const ringHubStage = document.getElementById("ringHubStage");
const ringHubToken = document.getElementById("ringHubToken");
const traceCaptionBox = document.getElementById("traceCaptionBox");
const traceCaptionEyebrow = document.getElementById("traceCaptionEyebrow");
const traceCaptionModel = document.getElementById("traceCaptionModel");
const traceCaptionText = document.getElementById("traceCaptionText");
const traceRevealBtn = document.getElementById("traceRevealBtn");
const traceRevealPrompt = document.getElementById("traceRevealPrompt");
const traceRevealHint = document.getElementById("traceRevealHint");
const traceRevealBadge = document.getElementById("traceRevealBadge");
const traceRevealAnswer = document.getElementById("traceRevealAnswer");
const tracePrevBtn = document.getElementById("tracePrevBtn");
const traceNextBtn = document.getElementById("traceNextBtn");
const jumpComposeCta = document.getElementById("jumpComposeCta");

const RING_STEP_FRACTIONS = [0.05, 0.21, 0.41, 0.59, 0.79];

function renderTrace(animate = false) {
  const step = TRACE_STEPS[activeTraceStep];
  const lens = STUDIO_LENSES[activeLens];
  if (!step || !lens) return;

  if (traceStepBadge) traceStepBadge.textContent = `TRACE · STEP ${activeTraceStep + 1}/${TRACE_STEPS.length}`;
  if (ringHubStage) ringHubStage.textContent = step.hubStage;
  if (ringHubToken) ringHubToken.textContent = step.hubToken;

  const customPhrase = (taskText && taskText.value.trim()) || "";
  if (tracePhraseChip) {
    tracePhraseChip.textContent = `“${customPhrase || lens.phrase.toLowerCase()}”`;
  }

  for (let i = 0; i < lens.tokens.length; i++) {
    const tokEl = document.getElementById(`nodeToken${i}`);
    if (tokEl) tokEl.textContent = lens.tokens[i];
  }

  ringNodes.forEach((btn, idx) => {
    const isActive = idx === activeTraceStep;
    const isVisited = idx < activeTraceStep;
    btn.classList.toggle("is-active", isActive);
    btn.classList.toggle("is-visited", isVisited);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  });

  traceDots.forEach((dot, idx) => {
    dot.classList.toggle("is-active", idx === activeTraceStep);
  });

  if (ringProgressArc) {
    const totalLen =
      typeof ringProgressArc.getTotalLength === "function"
        ? ringProgressArc.getTotalLength()
        : 1326;
    const fraction = RING_STEP_FRACTIONS[activeTraceStep] ?? 0.2;
    const arcLen = Math.round(totalLen * fraction);
    ringProgressArc.setAttribute("stroke-dasharray", `${arcLen} ${Math.ceil(totalLen)}`);
  }

  if (traceCaptionEyebrow) traceCaptionEyebrow.textContent = step.eyebrow;
  if (traceCaptionModel) {
    traceCaptionModel.textContent = step.modelBadge;
    traceCaptionModel.className = step.badgeClass;
  }
  if (traceCaptionText) traceCaptionText.textContent = step.caption;
  if (traceRevealPrompt) traceRevealPrompt.textContent = step.prompt;

  if (traceRevealAnswer) {
    traceRevealAnswer.textContent = lens.outputs[activeTraceStep] || "";
    traceRevealAnswer.hidden = !traceRevealOpen;
  }
  if (traceRevealBtn) {
    traceRevealBtn.setAttribute("aria-expanded", traceRevealOpen ? "true" : "false");
  }
  if (traceRevealBadge) {
    traceRevealBadge.textContent = traceRevealOpen ? "Hide" : "Reveal";
  }
  if (traceRevealHint) {
    traceRevealHint.textContent = traceRevealOpen ? "Tap to collapse output" : "Think first, then tap to reveal";
  }

  if (tracePrevBtn) tracePrevBtn.disabled = activeTraceStep === 0;
  if (traceNextBtn) {
    traceNextBtn.textContent =
      activeTraceStep === TRACE_STEPS.length - 1 ? "Restart loop ↺" : "Next step →";
  }

  if (animate && traceCaptionBox) {
    traceCaptionBox.classList.remove("is-switching");
    void traceCaptionBox.offsetWidth;
    traceCaptionBox.classList.add("is-switching");
  }
}

function setTraceStep(nextIndex) {
  const bounded = ((nextIndex % TRACE_STEPS.length) + TRACE_STEPS.length) % TRACE_STEPS.length;
  activeTraceStep = bounded;
  traceRevealOpen = false;
  renderTrace(true);
}

function setStudioLens(nextLens) {
  if (!STUDIO_LENSES[nextLens]) return;
  activeLens = nextLens;
  const lens = STUDIO_LENSES[nextLens];
  lensPills.forEach((pill) => {
    const active = pill.dataset.lens === nextLens;
    pill.classList.toggle("is-active", active);
    pill.setAttribute("aria-selected", active ? "true" : "false");
  });
  if (heroHook) heroHook.textContent = lens.hook;
  if (heroSpeakLabel) heroSpeakLabel.textContent = lens.stripLabel;
  if (heroStripNote) heroStripNote.textContent = lens.stripNote;
  renderTrace(true);
}

lensPills.forEach((pill) => {
  pill.addEventListener("click", () => setStudioLens(pill.dataset.lens));
});

if (heroSpeakCta) {
  heroSpeakCta.addEventListener("click", async () => {
    const lens = STUDIO_LENSES[activeLens];
    if (!lens) return;
    taskText.value = lens.phrase;
    reminderLanguage.value = lens.lang;
    updateCharCount();
    updateActiveQuickChip();
    await detectTimeWords(lens.phrase);
    renderTrace(false);
    const target = document.getElementById("composerSection");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    showStatus("Sample phrase loaded from Hero. Tap Save & Play Nudge (or click Speak Task).", "info");
    setTimeout(() => taskText.focus({ preventScroll: true }), 260);
  });
}

if (jumpComposeCta) {
  jumpComposeCta.addEventListener("click", () => {
    setTimeout(() => taskText.focus({ preventScroll: true }), 260);
  });
}

ringNodes.forEach((node) => {
  node.addEventListener("click", () => {
    const idx = Number(node.dataset.step);
    if (!Number.isNaN(idx)) setTraceStep(idx);
  });
  node.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      const next = (activeTraceStep + 1) % TRACE_STEPS.length;
      setTraceStep(next);
      ringNodes[next]?.focus();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      const prev = (activeTraceStep - 1 + TRACE_STEPS.length) % TRACE_STEPS.length;
      setTraceStep(prev);
      ringNodes[prev]?.focus();
    }
  });
});

if (traceRevealBtn) {
  traceRevealBtn.addEventListener("click", () => {
    traceRevealOpen = !traceRevealOpen;
    renderTrace(false);
  });
}

if (tracePrevBtn) {
  tracePrevBtn.addEventListener("click", () => setTraceStep(activeTraceStep - 1));
}

if (traceNextBtn) {
  traceNextBtn.addEventListener("click", () => setTraceStep(activeTraceStep + 1));
}

journeySteps.forEach((link) => {
  link.addEventListener("click", () => {
    journeySteps.forEach((s) => s.classList.toggle("is-active", s === link));
  });
});

taskText.addEventListener("input", () => {
  renderTrace(false);
});

async function init() {
  renderQuickChips();
  renderTrace(false);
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
